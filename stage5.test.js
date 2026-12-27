import assert from "node:assert/strict";
import { chromium } from "playwright";
import { existsSync } from "node:fs";
const browser = await chromium.launch({
  executablePath: existsSync("/usr/bin/chromium")
    ? "/usr/bin/chromium"
    : undefined,
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({ viewport: { width: 1360, height: 820 } });
p.on("pageerror", (e) => {
  throw e;
});
p.setDefaultTimeout(8000);
await p.goto(process.env.BASE || "http://localhost:5173");
const click = (k) => p.click('[data-key="' + k + '"]');
p.on("dialog", (d) => d.accept());
async function paint(t, x, y, X, Y) {
  await click("paint" + t);
  await p.mouse.move(x, y);
  await p.mouse.down();
  await p.mouse.move(X, Y, { steps: 3 });
  assert.ok(await p.locator("#measure line").count());
  await p.mouse.up();
}
await paint(11, 454, 260, 890, 601);
await p.waitForSelector("[data-field=color]");
await paint(10, 400, 316, 960, 373);
await paint(6, 347, 172, 347, 347);
await paint(7, 347, 352, 347, 455);
await paint(8, 347, 460, 347, 654);
await paint(9, 331, 158, 968, 697);
assert.equal(await p.locator(".tree").count(), 9);
await click("obj1");
await p.screenshot({ path: "/tmp/cad5.png" });
await p.mouse.click(667, 444, { button: "right" });
await p.waitForSelector("#context:not([hidden])");
await p.keyboard.press("Escape");
await click("save");
await p.click("#records");
await p.click('#recordsPanel button:text-is("恢复")');
assert.equal(await p.locator(".tree").count(), 3);
await click("undo");
assert.equal(await p.locator(".tree").count(), 9);
await click("manage");
await p.selectOption("[name=state]", "1");
await p.fill("[name=sku]", "SKU1");
await p.fill("#amount", "8");
await p.click("#inbound");
assert.equal(await p.inputValue("[name=qty]"), "8");
await p.fill("#amount", "10");
await p.click("#outbound");
assert.equal(await p.inputValue("[name=qty]"), "8");
await p.fill("#amount", "3");
await p.click("#outbound");
assert.equal(await p.inputValue("[name=qty]"), "5");
await click("save");
await p.reload();
await click("manage");
await p.click("#records");
await p.waitForSelector("#recordsPanel tbody tr");
assert.equal(await p.locator("#recordsPanel tbody tr").count(), 2);
await p.screenshot({ path: "/tmp/log5.png" });
await browser.close();
