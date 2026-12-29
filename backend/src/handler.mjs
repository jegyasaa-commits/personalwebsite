// POST /ask: answers a visitor's question about the resume, using Claude.
// Safeguards: origin allowlist, input caps, per-IP and global daily limits,
// capped output, structured output limited to known role ids, no raw IPs or
// question text in logs. The API key lives in SSM Parameter Store.
import Anthropic from "@anthropic-ai/sdk";
import { readFileSync } from "node:fs";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { SSMClient, GetParameterCommand } from "@aws-sdk/client-ssm";
import { buildSystemPrompt, buildOutputSchema } from "./prompt.mjs";
import { hashIp, windows, consume } from "./ratelimit.mjs";

const LIMITS = {
  questionChars: 400,
  historyTurns: 4,
  historyChars: 1200,
  bodyBytes: 8000,
  answerChars: 900,
};

export function createHandler(deps) {
  const { resume, getClient, ddb, env, now = () => Date.now(), log = (o) => console.log(JSON.stringify(o)) } = deps;
  const system = buildSystemPrompt(resume);
  const schema = buildOutputSchema(resume);
  const roleIds = new Set(resume.roles.map((r) => r.id));
  const allowed = new Set(String(env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean));
  const limits = {
    perIpHour: Number(env.LIMIT_PER_IP_HOUR || 10),
    perIpDay: Number(env.LIMIT_PER_IP_DAY || 30),
    globalDay: Number(env.LIMIT_GLOBAL_DAY || 500),
  };

  const reply = (statusCode, body) => ({ statusCode, headers: { "content-type": "application/json", "cache-control": "no-store" }, body: JSON.stringify(body) });

  return async function handler(event) {
    const started = now();
    const origin = event.headers?.origin || event.headers?.Origin || "";
    if (!allowed.has(origin)) return reply(403, { error: "forbidden" });
    if (event.requestContext?.http?.method !== "POST") return reply(405, { error: "method_not_allowed" });

    // ---- Validate input ----
    const raw = event.isBase64Encoded ? Buffer.from(event.body || "", "base64").toString("utf8") : event.body || "";
    if (raw.length > LIMITS.bodyBytes) return reply(413, { error: "too_large" });
    let input;
    try { input = JSON.parse(raw); } catch { return reply(400, { error: "bad_json" }); }
    const question = typeof input?.question === "string" ? input.question.trim() : "";
    if (!question || question.length > LIMITS.questionChars) return reply(400, { error: "bad_question", max: LIMITS.questionChars });
    const history = Array.isArray(input.history) ? input.history.slice(-LIMITS.historyTurns) : [];
    const messages = [];
    for (const turn of history) {
      const q = typeof turn?.q === "string" ? turn.q.slice(0, LIMITS.questionChars) : "";
      const a = typeof turn?.a === "string" ? turn.a.slice(0, LIMITS.historyChars) : "";
      if (q && a) messages.push({ role: "user", content: q }, { role: "assistant", content: a });
    }
    messages.push({ role: "user", content: question });

    // ---- Rate limits ----
    const ip = event.requestContext?.http?.sourceIp || "unknown";
    const hit = await consume(ddb, env.RATE_TABLE, windows(hashIp(ip, env.IP_SALT || "salt"), now(), limits));
    if (hit) {
      log({ event: "rate_limited", scope: hit });
      return reply(429, { error: "rate_limited", scope: hit });
    }

    // ---- Ask Claude ----
    let res;
    try {
      const client = await getClient();
      const model = env.MODEL || "claude-haiku-5-5";
      // Haiku has no server-side refusal fallback; a refusal is handled below either way.
      const fallback = model.startsWith("claude-haiku") ? {} : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" };
      res = await client.beta.messages.create({
        model,
        max_tokens: 2000,
        ...fallback,
        output_config: { effort: "low", format: { type: "json_schema", schema } },
        system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
        messages,
      });
    } catch (err) {
      const status = err instanceof Anthropic.APIError ? err.status : undefined;
      log({ event: "anthropic_error", status, name: err?.name });
      return reply(502, { error: "upstream" });
    }

    const usage = res.usage || {};
    const base = { model: res.model, stop: res.stop_reason, in: usage.input_tokens, out: usage.output_tokens, cache_read: usage.cache_read_input_tokens, ms: now() - started };
    if (res.stop_reason === "refusal") {
      log({ event: "answer", ...base });
      return reply(200, { answer: "I can't help with that one. Ask me about Jegyasa's experience, skills or how she works with founders.", role_ids: [], in_scope: false });
    }
    if (res.stop_reason !== "end_turn") {
      log({ event: "bad_stop", ...base });
      return reply(502, { error: "upstream" });
    }

    const text = (res.content || []).filter((b) => b.type === "text").map((b) => b.text).join("");
    let out;
    try { out = JSON.parse(text); } catch { log({ event: "bad_output", ...base }); return reply(502, { error: "upstream" }); }
    const answer = typeof out?.answer === "string" ? out.answer.trim().slice(0, LIMITS.answerChars) : "";
    if (!answer) { log({ event: "bad_output", ...base }); return reply(502, { error: "upstream" }); }
    const role_ids = Array.isArray(out.role_ids) ? [...new Set(out.role_ids.filter((id) => roleIds.has(id)))] : [];
    const in_scope = out.in_scope !== false;

    log({ event: "answer", ...base, in_scope, roles: role_ids.length });
    return reply(200, { answer, role_ids, in_scope });
  };
}

// ---- Lambda wiring (runs once per cold start) ----
let clientPromise;
function getClient() {
  clientPromise ??= (async () => {
    const ssm = new SSMClient({});
    const p = await ssm.send(new GetParameterCommand({ Name: process.env.API_KEY_PARAM, WithDecryption: true }));
    return new Anthropic({ apiKey: p.Parameter.Value, maxRetries: 1, timeout: 20_000 });
  })().catch((err) => { clientPromise = undefined; throw err; });
  return clientPromise;
}

let lambdaHandler;
export async function handler(event) {
  lambdaHandler ??= createHandler({
    resume: JSON.parse(readFileSync(new URL("./resume.json", import.meta.url), "utf8")),
    getClient,
    ddb: new DynamoDBClient({}),
    env: process.env,
  });
  return lambdaHandler(event);
}
