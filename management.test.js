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
await click("manage");
await p.selectOption("[name=state]", "1");
await p.fill("#inventory [name=sku]", "SKU102");
await p.fill("#inventory [name=name]", "轴承");
await p.fill("#inventory [name=qty]", "54");
await p.click("#inventory button");
assert.equal(await p.innerText(".metric strong"), "2.8%");
await p.screenshot({ path: "/tmp/mgmt.png" });
await p.fill("#query", "sku102");
await p.press("#query", "Enter");
assert.equal(await p.innerText(".badge"), "A-01-01-01");
await p.fill("#inventory [name=qty]", "55");
await click("save");
const [download] = await Promise.all([
  p.waitForEvent("download"),
  click("export"),
]);
await p.reload();
await click("manage");
assert.equal(await p.inputValue("[name=qty]"), "55");
await click("design");
await click("pick0");
await click("del");
assert.equal(await p.locator(".cells button").count(), 12);
p.on("dialog", (d) => d.accept());
await p.setInputFiles("#upload", await download.path());
await p.waitForSelector('output:text-is("已导入，请保存布局")');
await click("manage");
assert.equal(await p.inputValue("[name=qty]"), "55");
await browser.close();
