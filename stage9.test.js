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
p.on("pageerror", (e) => console.log(e.message));
await p.goto(process.env.BASE || "http://localhost:5173");
await p.waitForSelector("canvas[data-ready]");
p.setDefaultTimeout(6500);
const click = (key, multi = false) =>
  p.click('[data-key="' + key + '"]', { modifiers: multi ? ["Control"] : [] });
const count = () => p.locator(".tree button:first-child.on").count();
const field = async (key, v) => {
  const el = p.locator('[data-field="' + key + '"]');
  await el.fill(v);
  await el.press("Tab");
};
p.on("dialog", (d) => d.accept("双列模板"));
await click("obj1");
await p.click("#right summary");
await field("w0", "2");
await field("h1", "1.5");
await click("storeRack");
await click("reuse0");
assert.equal(await p.inputValue("[data-field=w]"), "6.5");
assert.equal(await p.inputValue("[data-field=h]"), "3.7");
await click("array");
await p.fill("[name=columnGap]", "0.5");
await p.click("dialog .primary");
assert.equal(await count(), 4);
await click("bundle");
await click("save");
await p.reload();
await p.waitForSelector("canvas[data-ready]");
await click("obj5");
assert.equal(await count(), 4);
await click("copy");
await click("obj5");
assert.equal(await count(), 4);
await click("unbundle");
await click("obj1");
await click("obj2", true);
await click("obj3", true);
await click("alignx0");
await click("alignzgap");
await p.screenshot({ path: "/tmp/v9.png" });
await click("add1");
await click("add12");
await click("add2");
await click("obj13", true);
await click("obj14", true);
await click("assemble");
await p.fill("#assemble9 [name=r]", "3");
await p.click("#assemble9 .primary");
assert.equal(await p.locator(".cells button").count(), 3);
await click("undo");
assert.equal(await p.locator(".tree").count(), 15);
await b.close();

const { magnet, arrange, rotate, cleanRack } = await import("./editor.js");
const sample = {
  x: 0,
  z: 0,
  w: 2,
  d: 2,
  h: 3,
  t: 0,
  angle: 0,
  cells: [{ i: 0, n: 2, inventory: { qty: 4 }, tag: { id: "ESL" } }],
};
const fresh = cleanRack(sample);
assert.equal(fresh.cells[0].n, 2);
assert.equal(fresh.cells[0].inventory, undefined);
assert.equal(fresh.cells[0].tag, undefined);
const moved = { ...sample, x: 2.08, z: 0.08 };
assert.match(
  magnet(moved, [sample], (x, z) => [x, z]),
  /line/,
);
assert.equal(moved.x, 2);
assert.ok(Math.abs(moved.z) < 1e-9);
const blocks = [{ ...sample }, { ...sample, x: 3, w: 4 }, { ...sample, x: 10 }];
assert.ok(arrange(blocks, "xgap"));
assert.equal(blocks[1].x, 5);
blocks.forEach((v) => (v.bundle = "g"));
rotate(blocks);
assert.equal(blocks[0].z, 5);
assert.equal(blocks[2].z, -5);
