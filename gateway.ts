import type { IncomingMessage } from "node:http";
type Reply = (status: number, data?: unknown) => void;
export async function gateway(req: IncomingMessage, id: string, reply: Reply) {
  const endpoint = process.env.ESL_GATEWAY_URL;
  if (req.method === "GET")
    return reply(200, { mode: endpoint ? "http" : "simulation" });
  if (req.method !== "POST") return reply(405);
  if (
    req.headers["x-warehouse-action"] !== "label" ||
    !req.headers["content-type"]?.startsWith("application/json")
  )
    return reply(403);
  req.setEncoding("utf8");
  let body = "";
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 4096) return reply(413);
  }
  let data;
  try {
    data = JSON.parse(body);
  } catch {
    return reply(400);
  }
  if (!data) return reply(400);
  const { device, bin, name, sku, qty, lit, commandId } = data;
  if (
    ![name, sku, device, bin, commandId].every(
      (s) => typeof s === "string" && s.length <= 100,
    ) ||
    !/^[-A-Z0-9_]{1,32}$/.test(device) ||
    !Number.isSafeInteger(qty) ||
    qty < 0 ||
    qty > 999999999 ||
    typeof lit !== "boolean" ||
    !commandId
  )
    return reply(400);
  const payload = {
    warehouse: id,
    device,
    bin,
    name,
    sku,
    qty,
    lit,
    commandId,
  };
  if (!endpoint)
    return reply(200, {
      mode: "simulation",
      accepted: true,
      device,
      commandId,
    });
  try {
    const url = new URL(endpoint);
    if (
      url.protocol !== "https:" &&
      !(
        url.protocol === "http:" &&
        ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
      )
    )
      return reply(503);
    const headers: Record<string, string> = {
      "content-type": "application/json",
    };
    if (process.env.ESL_GATEWAY_TOKEN)
      headers.Authorization = "Bearer " + process.env.ESL_GATEWAY_TOKEN;
    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(5000),
      redirect: "error",
    });
    if (!response.ok) return reply(502);
    const ack = await response.json();
    if (
      ack.accepted !== true ||
      ack.device !== device ||
      ack.commandId !== commandId
    )
      return reply(502);
    return reply(200, { mode: "http", accepted: true, device, commandId });
  } catch {
    return reply(502);
  }
}
