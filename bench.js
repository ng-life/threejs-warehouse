import { chromium } from "playwright";
import { existsSync } from "node:fs";
const b = await chromium.launch({
  executablePath: existsSync("/usr/bin/chromium")
    ? "/usr/bin/chromium"
    : undefined,
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ viewport: { width: 1360, height: 820 } });
p.on("pageerror", console.error);
const large = process.env.LARGE === "1";
await p.addInitScript((large) => {
  localStorage.warehouse = JSON.stringify(
    Array.from({ length: 100 }, (_, i) => ({
      id: i + 1,
      t: 0,
      name: "A" + (i + 1),
      x: (i % 10) * 8,
      z: Math.floor(i / 10) * 4,
      w: 6,
      h: 3.3,
      d: 1.35,
      angle: 0,
      c: large ? 10 : 4,
      r: large ? 10 : 3,
      stock: true,
      cells: Array.from({ length: large ? 100 : 12 }, (_, i) => ({ i, n: 1 })),
    })),
  );
}, large);
await p.goto(process.env.BASE || "http://localhost:5173");
await p.waitForSelector("[data-key=obj100]");
await p.waitForTimeout(800);
console.log(
  large ? "10000 bins" : "1200 bins",
  await p.locator("main canvas").getAttribute("data-calls"),
);
await b.close();
