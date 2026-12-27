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
await p.mouse.move(470, 493);
await p.mouse.down();
await p.mouse.move(530, 508, { steps: 4 });
await p.mouse.up();
assert.notEqual(await p.inputValue("[data-field=x]"), "0");
const click = (k) => p.click('[data-key="' + k + '"]', { timeout: 3000 });
await click("undo");
await click("cell");
await p.mouse.click(470, 493);
assert.equal(await p.locator(".cells .on").count(), 1);
await click("select");
for (let k of [
  "pick0",
  "pick1",
  "merge",
  "pick0",
  "del",
  "fill0",
  "undo",
  "redo",
  "save",
])
  await click(k);
await p.reload();
await p.waitForSelector('[data-key="pick0"]');
assert.match(await p.locator("article").innerText(), /11 货位/);
await click("fill1");
for (const key of ["pick0", "pick1", "pick4", "pick5", "merge"])
  await click(key);
assert.equal(await p.locator(".cells button").count(), 9);
await click("pick0");
await click("split");
assert.equal(await p.locator(".cells button").count(), 12);
await click("lock1");
assert.ok(await p.isDisabled("[data-field=x]"));
await click("lock1");
await click("hide2");
const z = p.locator("[data-field=z]");
await z.fill("0");
await z.press("Tab");
assert.equal(await z.inputValue(), "4.4");
await click("hide2");
await p.click("#right summary");
await p.fill("[data-field=h0]", "1.4");
await p.press("[data-field=h0]", "Tab");
assert.equal(await p.inputValue("[data-field=h]"), "3.6");
await p.selectOption("#view", "top");
await click("marquee");
await p.mouse.move(260, 170);
await p.mouse.down();
await p.mouse.move(1040, 730);
await p.mouse.up();
assert.equal(await p.locator(".tree button:first-child.on").count(), 3);
await click("obj1");
await p.selectOption("#view", "iso");
await click("array");
await p.click("dialog .primary");
assert.equal(await p.locator(".tree").count(), 7);
await click("undo");
assert.equal(await p.locator(".tree").count(), 3);
await click("fit");
await p.screenshot({ path: "/tmp/new.png" });
await b.close();
