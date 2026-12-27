import { gateway } from "./gateway.ts";
import { createServer } from "node:http";
import { Readable } from "node:stream";
import assert from "node:assert/strict";
let wrong = false;
const server = createServer(async (req, res) => {
  let data = "";
  req.setEncoding("utf8");
  for await (const chunk of req) data += chunk;
  const { device, commandId, name } = JSON.parse(data);
  assert.equal(name, "螺丝");
  assert.equal(req.headers.authorization, "Bearer test");
  res.end(
    JSON.stringify({
      accepted: true,
      device,
      commandId: wrong ? "other" : commandId,
    }),
  );
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
process.env.ESL_GATEWAY_URL = "http://127.0.0.1:" + server.address().port;
process.env.ESL_GATEWAY_TOKEN = "test";
try {
  for (wrong of [false, true]) {
    const payload = Buffer.from(
      JSON.stringify({
        name: "螺丝",
        sku: "X",
        device: "ESL-1",
        commandId: "abc",
        bin: "A",
        lit: true,
        qty: 3,
      }),
    );
    const req = Object.assign(
      Readable.from([payload.subarray(0, 11), payload.subarray(11)], {
        objectMode: false,
      }),
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-warehouse-action": "label",
        },
      },
    );
    assert.equal(await gateway(req, "test", (code) => code), wrong ? 502 : 200);
  }
} finally {
  server.close();
}
