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
p.on("console", (m) => {
  if (m.type() === "error") console.log(m.text().slice(0, 160));
});
await click("manage");
await p.selectOption("[name=state]", "1");
await p.fill("#inventory [name=name]", "精密轴承");
await p.fill("#inventory [name=sku]", "B-290");
await p.fill("#inventory [name=qty]", "36");
await p.click("#inventory button");
await click("tags");
await p.fill("#device", "esl-007");
await p.click("#bind");
await p.click("#bindRack");
await p.click("#light");
await p.screenshot({ path: "/tmp/label7.png" });
await p.click("#closeTag");
await p.screenshot({ path: "/tmp/rack7.png" });
await click("go1_1");
await click("tags");
await p.fill("#device", "ESL-007");
await p.click("#bind");
assert.match(await p.innerText("#tagPanel [role=alert]"), /其他货位/);
await p.click("#closeTag");
await click("save");
await p.reload();
await p.click("#warehouses");
await p.click("#push");
await p.waitForSelector('#stores :text("已上传到服务端")');
await p.keyboard.press("Escape");
const id = await p.evaluate(
  () => JSON.parse(localStorage.getItem("warehouse.workspace.v4")).current,
);
const url = new URL("/api/warehouses/" + id, p.url()).href;
const data = await (await p.request.get(url + "/tags")).json();
assert.equal(data.devices.length, 12);
assert.equal(data.devices[0].lit, true);
assert.equal(data.devices[0].qty, 36);
await click("twin");
await p.waitForSelector("#twin[open] .tPanel canvas");
await p.waitForTimeout(600);
await p.screenshot({ path: "/tmp/twin7.png" });
await p.selectOption("#destination", "A-02-02-02");
await p.click("#playRoute");
await p.waitForTimeout(850);
await p.click("#playRoute");
assert.match(await p.innerText(".routeStatus"), /暂停/);
await p.screenshot({ path: "/tmp/route7.png" });
await p.click("#playRoute");
await p.waitForSelector('.routeStatus:text("仿真完成")', { timeout: 55000 });
await p.selectOption("#destination", "A-01-01-01");
await p.click("#walk");
await p.keyboard.down("KeyS");
await p.waitForTimeout(450);
await p.keyboard.up("KeyS");
await p.screenshot({ path: "/tmp/walk7.png" });
await p.click("#walk");
await p.click("#nextLit");
assert.equal(await p.inputValue("#destination"), "A-01-01-01");
const updated = await (await p.request.get(url)).json();
updated.objects[0].cells[0].inventory.qty = 49;
assert.equal((await p.request.put(url, { data: updated })).status(), 200);
await p.check(".tHead input");
await p.waitForSelector('.source:text("服务端 v2")');
assert.equal(await p.innerText(".metrics div:nth-child(2) strong"), "49");
await p.click("#exitTwin");
await p.waitForSelector("#twin", { state: "detached" });
await click("manage");
assert.equal(await p.inputValue("[name=qty]"), "36");
await click("go1_1");
await click("tags");
await p.click("#dark");
await p.click("#unbind");
await p.click("#closeTag");
await click("save");
const saved = await p.evaluate(
  () => JSON.parse(localStorage.getItem("warehouse.workspace.v4")).list[0],
);
assert.equal(saved.objects[0].cells[1].tag, undefined);
assert.equal(saved.objects[0].cells[0].tag.lit, false);
await browser.close();
