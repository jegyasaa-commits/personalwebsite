import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import Anthropic from "@anthropic-ai/sdk";
import { createHandler } from "../src/handler.mjs";

const resume = JSON.parse(readFileSync(new URL("../src/resume.json", import.meta.url), "utf8"));
const ORIGIN = "https://jegyasa.com";

function fakeDdb() {
  const counts = new Map();
  return { counts, send: async (cmd) => {
    const { Key, ExpressionAttributeValues: v } = cmd.input;
    const k = Key.pk.S, n = counts.get(k) || 0;
    if (n >= Number(v[":limit"].N)) { const e = new Error("cond"); e.name = "ConditionalCheckFailedException"; throw e; }
    counts.set(k, n + 1); return {};
  } };
}
function fakeClient(response) {
  const calls = [];
  return { calls, client: { beta: { messages: { create: async (p) => { calls.push(p); return typeof response === "function" ? response(p) : response; } } } } };
}
const ok = (obj, extra = {}) => ({ model: "claude-opus-5-6", stop_reason: "end_turn", usage: { input_tokens: 10, output_tokens: 5 }, content: [{ type: "text", text: JSON.stringify(obj) }], ...extra });
const ev = (body, { origin = ORIGIN, ip = "1.2.3.4", method = "POST" } = {}) => ({ headers: { origin }, requestContext: { http: { method, sourceIp: ip } }, body: JSON.stringify(body) });
const make = (fc, ddb = fakeDdb(), env = {}) => createHandler({ resume, getClient: async () => fc.client, ddb, env: { ALLOWED_ORIGINS: `${ORIGIN},https://www.jegyasa.com`, RATE_TABLE: "t", ...env }, log: () => {} });

test("rejects other origins", async () => {
  const r = await make(fakeClient(ok({})))(ev({ question: "hi" }, { origin: "https://evil.example" }));
  assert.equal(r.statusCode, 403);
});

test("validates the question", async () => {
  const h = make(fakeClient(ok({})));
  assert.equal((await h(ev({ question: "" }))).statusCode, 400);
  assert.equal((await h(ev({ question: "x".repeat(401) }))).statusCode, 400);
  assert.equal((await h({ ...ev({}), body: "{not json" })).statusCode, 400);
});

test("answers, keeps only known role ids, sends the expected request", async () => {
  const fc = fakeClient(ok({ answer: "She led it.", role_ids: ["grant-thornton", "made-up", "grant-thornton"], in_scope: true }));
  const r = await make(fc)(ev({ question: "Has she led a fundraise?", history: [{ q: "Hi", a: "Hello" }, { q: 5, a: "bad" }] }));
  assert.equal(r.statusCode, 200);
  assert.deepEqual(JSON.parse(r.body), { answer: "She led it.", role_ids: ["grant-thornton"], in_scope: true });
  const p = fc.calls[0];
  assert.equal(p.model, "claude-haiku-5-5");
  assert.equal(p.fallbacks, undefined);
  assert.equal(p.output_config.format.type, "json_schema");
  assert.deepEqual(p.output_config.format.schema.properties.role_ids.items.enum, resume.roles.map((x) => x.id));
  assert.equal(p.system[0].cache_control.type, "ephemeral");
  assert.ok(p.system[0].text.includes(resume.roles[1].id));
  assert.deepEqual(p.messages.map((m) => m.role), ["user", "assistant", "user"]);
});

test("per-IP hourly limit kicks in on the 11th question", async () => {
  const h = make(fakeClient(ok({ answer: "a", role_ids: [], in_scope: true })));
  for (let i = 0; i < 10; i++) assert.equal((await h(ev({ question: "q" }))).statusCode, 200);
  const r = await h(ev({ question: "q" }));
  assert.equal(r.statusCode, 429);
  assert.equal(JSON.parse(r.body).scope, "ip");
  assert.equal((await h(ev({ question: "q" }, { ip: "5.6.7.8" }))).statusCode, 200);
});

test("global daily cap applies across visitors", async () => {
  const h = make(fakeClient(ok({ answer: "a", role_ids: [], in_scope: true })), fakeDdb(), { LIMIT_GLOBAL_DAY: "3" });
  for (let i = 0; i < 3; i++) await h(ev({ question: "q" }, { ip: `9.9.9.${i}` }));
  const r = await h(ev({ question: "q" }, { ip: "8.8.8.8" }));
  assert.equal(JSON.parse(r.body).scope, "global");
});

test("handles refusal, bad stop and upstream errors without leaking details", async () => {
  const refusal = await make(fakeClient(ok({}, { stop_reason: "refusal", content: [] })))(ev({ question: "q" }));
  assert.equal(refusal.statusCode, 200);
  assert.equal(JSON.parse(refusal.body).in_scope, false);
  const cut = await make(fakeClient(ok({}, { stop_reason: "max_tokens" })))(ev({ question: "q" }));
  assert.equal(cut.statusCode, 502);
  const boom = await make(fakeClient(() => { throw new Anthropic.APIConnectionError({ message: "down" }); }))(ev({ question: "q" }));
  assert.equal(boom.statusCode, 502);
  assert.deepEqual(JSON.parse(boom.body), { error: "upstream" });
});

test("raw IPs are never stored", async () => {
  const ddb = fakeDdb();
  await make(fakeClient(ok({ answer: "a", role_ids: [], in_scope: true })), ddb)(ev({ question: "q" }));
  for (const k of ddb.counts.keys()) assert.ok(!k.includes("1.2.3.4"));
});

test("the SDK exposes the beta messages API used by the handler", () => {
  const c = new Anthropic({ apiKey: "test" });
  assert.equal(typeof c.beta.messages.create, "function");
});

test("Haiku requests omit the server-side fallback", async () => {
  const fc = fakeClient(ok({ answer: "a", role_ids: [], in_scope: true }));
  await make(fc, fakeDdb(), { MODEL: "claude-haiku-5-5" })(ev({ question: "q" }));
  assert.equal(fc.calls[0].model, "claude-haiku-5-5");
  assert.equal(fc.calls[0].fallbacks, undefined);
  assert.equal(fc.calls[0].betas, undefined);
});

test("Opus requests keep the server-side fallback", async () => {
  const fc = fakeClient(ok({ answer: "a", role_ids: [], in_scope: true }));
  await make(fc, fakeDdb(), { MODEL: "claude-opus-5-6" })(ev({ question: "q" }));
  assert.equal(fc.calls[0].fallbacks, "default");
});
