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
p.setDefaultTimeout(18000);
p.on("dialog", (d) => d.accept());
await click("manage");
await click("tags");
await p.click("#bindRack");
await p.click("#closeTag");
await click("save");
await click("operations");
const tab = (i) => p.locator(".opTabs button").nth(i).click();
const get = () =>
  p.evaluate(
    () => JSON.parse(localStorage.getItem("warehouse.workspace.v4")).list[0],
  );
const a = "A-01-01-01",
  b = "A-01-01-02";
await tab(1);
await p.fill("#source", "ESL-1-1");
await p.fill("#stockSku", "SKU-110");
await p.fill("#stockName", "精密轴承");
await p.fill("#stockQty", "40");
await p.click("#commitStock");
assert.equal((await get()).objects[0].cells[0].inventory.qty, 40);
await p.click('.opActions button:text-is("移库")');
await p.fill("#source", a);
await p.fill("#target", b);
await p.fill("#stockQty", "45");
await p.click("#commitStock");
assert.match(await p.innerText(".opMessage"), /库存不足/);
assert.equal((await get()).movements.length, 1);
await p.fill("#stockQty", "12");
await p.click("#commitStock");
assert.equal((await get()).objects[0].cells[0].inventory.qty, 28);
await tab(0);
await p.click("#newJob");
await p.fill("#owner", "张明");
for (const [order, bin, qty] of [
  ["SO-1001", a, 2],
  ["SO-1002", a, 3],
  ["SO-1003", b, 4],
]) {
  await p.fill("#order", order);
  await p.fill("#jobBin", bin);
  await p.fill("#jobQty", String(qty));
  await p.click("#addLine");
}
await p.click("#createJob");
await p.waitForSelector("#tagConfirm");
await p.screenshot({ path: "/tmp/pick8.png" });
await p.fill("#verify", "A-99-01-01");
await p.click("#confirmScan");
assert.match(await p.innerText(".opMessage"), /扫码不匹配/);
let w = await get();
assert.equal(w.jobs[0].stops.length, 2);
assert.equal(w.movements.length, 3);
await p.click("#tagConfirm");
await p.reload();
await click("operations");
w = await get();
await p.fill("#verify", w.jobs[0].stops[1].bin);
await p.click("#confirmScan");
w = await get();
assert.equal(w.jobs[0].state, "done");
assert.equal(w.objects[0].cells[0].inventory.qty, 23);
assert.equal(w.objects[0].cells[1].inventory.qty, 8);
assert.equal(w.objects[0].cells.filter((c) => c.tag.lit).length, 0);
await tab(2);
await p.click("#newJob");
await p.fill("#owner", "李文");
await p.fill("#jobBin", a);
await p.click("#addLine");
await p.click("#createJob");
await p.fill("#verify", a);
await p.fill("#actual", "21");
await p.click("#confirmScan");
assert.equal((await get()).objects[0].cells[0].inventory.qty, 23);
await p.screenshot({ path: "/tmp/count8.png" });
await p.click("#settle");
assert.equal((await get()).objects[0].cells[0].inventory.qty, 21);
await tab(3);
await p.waitForSelector('.opCard small:text-is("模拟网关")');
await p.locator(".opLine .primary").first().click();
await p.waitForSelector('.opLine small:text("模拟回执")');
await p.screenshot({ path: "/tmp/device8.png" });
await p.setViewportSize({ width: 390, height: 800 });
await tab(1);
await p.screenshot({ path: "/tmp/scan8.png" });
assert.equal(
  await p
    .locator("#operations")
    .evaluate((el) => el.scrollWidth <= el.clientWidth),
  true,
);
await browser.close();
