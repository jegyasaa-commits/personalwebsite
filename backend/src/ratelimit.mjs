// Fixed-window counters in DynamoDB. Each window is one item with a TTL, and the
// increment is conditional, so concurrent requests can never exceed a limit.
import { createHash } from "node:crypto";
import { ConditionalCheckFailedException } from "@aws-sdk/client-dynamodb";
import { UpdateItemCommand } from "@aws-sdk/client-dynamodb";

export function hashIp(ip, salt) {
  // Store a salted hash, never the raw IP address.
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

export function windows(ipHash, now, limits) {
  const hour = Math.floor(now / 3_600_000);
  const day = Math.floor(now / 86_400_000);
  return [
    { key: `ip#${ipHash}#h${hour}`, limit: limits.perIpHour, ttl: (hour + 2) * 3600, scope: "ip" },
    { key: `ip#${ipHash}#d${day}`, limit: limits.perIpDay, ttl: (day + 2) * 86400, scope: "ip" },
    { key: `global#d${day}`, limit: limits.globalDay, ttl: (day + 2) * 86400, scope: "global" },
  ];
}

// Returns null when allowed, or the scope ("ip" | "global") of the first limit hit.
export async function consume(ddb, table, wins) {
  for (const w of wins) {
    try {
      await ddb.send(new UpdateItemCommand({
        TableName: table,
        Key: { pk: { S: w.key } },
        UpdateExpression: "ADD hits :one SET expires_at = :ttl",
        ConditionExpression: "attribute_not_exists(hits) OR hits < :limit",
        ExpressionAttributeValues: { ":one": { N: "1" }, ":limit": { N: String(w.limit) }, ":ttl": { N: String(w.ttl) } },
      }));
    } catch (err) {
      if (err instanceof ConditionalCheckFailedException || err?.name === "ConditionalCheckFailedException") return w.scope;
      throw err;
    }
  }
  return null;
}
