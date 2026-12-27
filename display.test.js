import assert from "node:assert/strict";
import { chromium } from "playwright";
import { existsSync } from "node:fs";
const browser = await chromium.launch({
  executablePath: existsSync("/usr/bin/chromium")
    ? "/usr/bin/chromium"
    : undefined,
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const context = await browser.newContext({ viewport: { width: 1360, height: 820 } });
const p = await context.newPage();
p.on("pageerror", (e) => {
  throw e;
});
p.setDefaultTimeout(8000);
await p.goto(process.env.BASE || "http://localhost:5173");
const click = (k) => p.click('[data-key="' + k + '"]');
p.setDefaultTimeout(18000);
await click("save");
await click("twin");
await p.waitForSelector("#twin[open]");
await p.click('#twin [title="全屏"]');
await p.waitForFunction(() => !!document.fullscreenElement);
await p.click('#twin [title="全屏"]');
await p.waitForFunction(() => !document.fullscreenElement);
const second = await p.context().newPage();
await second.goto(p.url());
await second.click("[data-key=manage]");
await second.selectOption("[name=state]", "1");
await second.fill("#inventory [name=qty]", "42");
await second.click("[data-key=save]");
await p.waitForSelector('.source:text("本机最新保存")');
assert.equal(await p.innerText(".metrics div:nth-child(2) strong"), "42");
await p.click("#exitTwin");
await browser.close();
