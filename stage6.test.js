import decode from "jsqr";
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
import Excel from "exceljs";
p.setDefaultTimeout(16000);
await click("axis");
await p.screenshot({ path: "/tmp/axes6.png" });
const axis = await p.locator("[data-axis=y] circle").boundingBox();
await p.mouse.move(axis.x + 12, axis.y + 12);
await p.mouse.down();
await p.mouse.move(axis.x + 12, axis.y - 22, { steps: 4 });
await p.mouse.up();
assert.ok(+(await p.inputValue("[data-field=y]")) > 0);
await click("undo");
await click("polygon");
for (const [x, y] of [
  [430, 510],
  [850, 510],
  [850, 570],
  [920, 570],
  [920, 714],
  [430, 714],
])
  await p.mouse.click(x, y);
await p.screenshot({ path: "/tmp/polygon6.png" });
await p.keyboard.press("Enter");
await p.waitForSelector("[data-key=obj4]");
await click("manage");
assert.equal(
  await p.innerText(".badge").then((t) => t.split(/\s/)[0].slice(0, 12)),
  "Z04-01-01-01",
);
await click("qr");
await p.waitForSelector("#qrDialog[open]");
await p.screenshot({ path: "/tmp/qr6.png" });
assert.ok(
  (await p.getAttribute("#qrDialog img", "src")).startsWith("data:image/png"),
);
const pixels = await p.locator("#qrDialog img").evaluate(async (img) => {
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 260;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, 260, 260);
  return [...ctx.getImageData(0, 0, 260, 260).data];
});
assert.equal(
  decode(new Uint8ClampedArray(pixels), 260, 260)?.data,
  "Z04-01-01-01",
);
await p.keyboard.press("Escape");
await click("excel");
const [download] = await Promise.all([
  p.waitForEvent("download"),
  p.click("#template"),
]);
const book = new Excel.Workbook();
await book.xlsx.readFile(await download.path());
const sheet = book.worksheets[0];
assert.equal(sheet.getCell("A2").text, "Z04-01-01-01");
for (let i = 2; i < 38; i++) {
  if (i % 5 === 0) continue;
  const r = sheet.getRow(i);
  r.getCell(2).value = "已占用";
  r.getCell(3).value = "零件";
  r.getCell(4).value = "P-" + i;
  r.getCell(5).value = ((i * 33) % 121) + 1;
}
sheet.addRow(["A-18-01-01", "空闲", "", "", 0]);
sheet.addRow(["A-18-01-01", "空闲", "", "", 0]);
const upload = async () =>
  p.setInputFiles("#excelDialog input", {
    name: "test.xlsx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    buffer: await book.xlsx.writeBuffer(),
  });
await upload();
await p.waitForSelector('#excelDialog [role=alert]:has-text("重复")');
sheet.spliceRows(39, 1);
p.on("dialog", (d) => d.accept());
await upload();
await p.waitForSelector("#excelDialog", { state: "hidden" });
await click("thermal");
await p.waitForSelector(".scale");
assert.match(await p.innerText("#total"), /37/);
await click("go1_0");
await p.screenshot({ path: "/tmp/heat6.png" });
await click("overview");
await click("save");
await p.reload();
await click("manage");
assert.equal(await p.inputValue("[name=qty]"), "67");
await browser.close();
