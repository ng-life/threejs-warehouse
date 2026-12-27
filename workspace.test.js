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
p.on("dialog", (d) => d.accept());
await p.click("#warehouses");
await p.fill('#stores input[placeholder="输入仓库名称"]', "二号仓库");
await p.click("#newStore");
assert.match(await p.innerText("#warehouses"), /二号/);
assert.equal(await p.locator(".tree").count(), 0);
await p.click("[data-key=add0]");
await p.click("[data-key=save]");
await p.click("#warehouses");
await p.click("#push");
await p.waitForSelector('#stores :text("已上传到服务端")');
const saved = await p.evaluate(() =>
  JSON.parse(localStorage.getItem("warehouse.workspace.v4")),
);
const url = new URL("/api/warehouses/" + saved.current, p.url()).href;
const w = await (await p.request.get(url)).json();
assert.equal(w.objects.length, 1);
assert.equal(
  (await p.request.put(url, { data: { ...w, revision: 0 } })).status(),
  409,
);
await p.screenshot({ path: "/tmp/stores.png" });
await p.click("#pull");
await p.waitForSelector("#stores", { state: "hidden" });
await p.click("#warehouses");
await p.click(".stores button:first-child");
await p.reload();
await p.waitForSelector("[data-key=obj3]");
assert.equal(await p.locator(".tree").count(), 3);
const second = await browser.newPage();
await second.addInitScript(
  (data) => (localStorage.warehouse = JSON.stringify(data)),
  w.objects,
);
await second.goto(p.url());
await second.waitForSelector("[data-key=obj4]");
await second.click("#warehouses");
await second.click("#stores summary");
await second.fill("#stores details input", w.id);
await second.click("#recover");
await second.waitForSelector("#stores", { state: "hidden" });
assert.match(await second.innerText("#warehouses"), /二号/);
await browser.close();
