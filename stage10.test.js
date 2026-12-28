import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { chromium } from "playwright";
const b = await chromium.launch({
  executablePath: existsSync("/usr/bin/chromium")
    ? "/usr/bin/chromium"
    : undefined,
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ viewport: { width: 1360, height: 820 } });
const errors = [];
p.on("pageerror", (e) => {
  errors.push(e.message);
  console.error(e);
});
p.on("dialog", (d) => {
  console.log(d.message());
  d.accept();
});
p.setDefaultTimeout(15000);
await p.goto(process.env.BASE || "http://localhost:5173");
await p.waitForSelector("canvas[data-ready]");
const click = (k) => p.click('[data-key="' + k + '"]');
await p.click(".devices10 summary");
for (const i of [13, 14, 15, 18]) await click("add" + i);
await p.screenshot({ path: "/tmp/parts10.png" });
await click("obj2");
await click("walk10");
await p.waitForSelector("#walk10 small:not(:empty)");
const pos = await p.textContent("#walk10 small");
assert.ok(Math.abs(parseFloat(pos.split("Z ")[1]) - 3.075) < 0.01);
await p.keyboard.down("w");
await p.waitForFunction(
  (v) => document.querySelector("#walk10 small").textContent !== v,
  pos,
);
await p.keyboard.up("w");
await p.screenshot({ path: "/tmp/walk10.png" });
await p.keyboard.press("Escape");
await p.waitForSelector("#walk10", { state: "hidden" });
const data = Buffer.from(new Float32Array([0, 0, 0, 2, 0, 0, 0, 2, 1]).buffer);
const doc = {
  asset: { version: "2.0" },
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [{ mesh: 0 }],
  meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
  accessors: [
    {
      bufferView: 0,
      componentType: 5126,
      count: 3,
      type: "VEC3",
      min: [0, 0, 0],
      max: [2, 2, 1],
    },
  ],
  bufferViews: [{ buffer: 0, byteLength: 36 }],
  buffers: [{ byteLength: 36 }],
};
const json = Buffer.from(
  JSON.stringify(doc).padEnd(Math.ceil(JSON.stringify(doc).length / 4) * 4),
);
const words = (...v) => Buffer.from(new Uint32Array(v).buffer);
const glb = Buffer.concat([
  words(0x46546c67, 2, 28 + json.length + 36, json.length, 0x4e4f534a),
  json,
  words(36, 0x004e4942),
  data,
]);
doc.buffers[0].uri =
  "data:application/octet-stream;base64," + data.toString("base64");
for (const [name, buffer] of [
  ["sample.glb", glb],
  ["sample.gltf", Buffer.from(JSON.stringify(doc))],
]) {
  await p.setInputFiles("#model10", {
    name,
    buffer,
    mimeType: "application/octet-stream",
  });
  await p.waitForSelector(
    "[data-key=obj" + (name.endsWith("glb") ? 8 : 9) + "]",
  );
  assert.equal(await p.inputValue("[data-field=w]"), "2");
}
await click("copy");
await click("save");
await p.reload();
await p.waitForSelector("canvas[data-ready]");
await click("obj10");
await p.waitForSelector('#right :text("已加载")');
assert.deepEqual(errors, []);
await b.close();
