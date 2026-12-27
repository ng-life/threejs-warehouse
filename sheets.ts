import { entries, labels, status } from "./inventory";
import type { Part, Bin } from "./types";
import { behind } from "./layout";
const headers = ["货位编码", "状态", "货物名称", "SKU", "库存数量"];
export async function spreadsheet(objects: Part[], name: string) {
  const { default: Excel } = await import("exceljs");
  const book = new Excel.Workbook(),
    sheet = book.addWorksheet("货位", {
      views: [{ state: "frozen", ySplit: 1 }],
    });
  sheet.columns = headers.map((header, i) => ({
    header,
    width: [26, 16, 32, 22, 16][i],
  }));
  sheet.getColumn(4).numFmt = "@";
  sheet.getRow(1).eachCell((c) => {
    c.font = { bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF2254BD" },
    };
  });
  for (const { c, id } of entries(objects)) {
    const a = c.inventory;
    const row = sheet.addRow([
      id,
      labels[status(c)],
      a?.name || "",
      a?.sku || "",
      a?.qty || 0,
    ]);
    row.getCell(2).dataValidation = {
      type: "list",
      formulae: ['"' + labels.join(",") + '"'],
    };
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([await book.xlsx.writeBuffer()]));
  a.download = name + "-货位.xlsx";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
export async function readSheet(file: File, original: Part[]) {
  if (file.size > 5 * 1024 * 1024) throw Error("文件不能超过 5 MB");
  const { default: Excel } = await import("exceljs");
  const book = new Excel.Workbook();
  await book.xlsx.load(await file.arrayBuffer());
  const sheet = book.worksheets[0];
  if (
    !sheet ||
    headers.some(
      (v, i) =>
        sheet
          .getRow(1)
          .getCell(i + 1)
          .text.trim() !== v,
    )
  )
    throw Error("表头不符，请使用本仓库导出的模板");
  if (sheet.rowCount > 50001) throw Error("最多 50000 个货位");
  const objects = structuredClone(original);
  const known = new Map(entries(objects).map((v) => [v.id, v]));
  const seen = new Set<string>(),
    newRacks = new Map<number, { row: number; col: number; c: Bin }[]>();
  let changed = 0;
  sheet.eachRow((row, index) => {
    if (index === 1) return;
    const fail = (msg: string) => {
      throw Error("第 " + index + " 行 · " + msg);
    };
    const [id, label, name, sku, amount] = headers.map((_, i) => {
      const c = row.getCell(i + 1);
      if (c.value != null && !["string", "number"].includes(typeof c.value))
        fail("请使用文本或数字，不能含公式");
      return c.text.trim();
    });
    if (!id && !label && !sku && !name && !amount) return;
    if (!id || seen.has(id)) fail("货位编码缺失或重复");
    seen.add(id);
    const state = labels.indexOf(label),
      qty = Number(amount || 0);
    if (state < 0) fail("未知状态");
    if (
      !Number.isSafeInteger(qty) ||
      qty > 999999999 ||
      (state === 1 ? qty < 1 : qty !== 0)
    )
      fail("占用数量须为正整数，其他状态数量须为 0");
    if (
      name.length > 60 ||
      sku.length > 60 ||
      (![1, 2].includes(state) && (sku || name))
    )
      fail("请检查货物名称和 SKU");
    const found = known.get(id);
    let cell: Bin;
    if (found) cell = found.c;
    else {
      const match = /^A-(\d{2,9})-(0[1-9]|10)-(0[1-9]|10)$/.exec(id);
      if (!match) return fail("未匹配货位，新货架请使用 A-编号-层-列");
      const rack = Number(match[1]);
      if (
        !rack ||
        String(rack).padStart(2, "0") !== match[1] ||
        objects.some((o) => o.id === rack)
      )
        fail("组件编号已使用或货位不存在");
      cell = { i: 0, n: 1 };
      if (!newRacks.has(rack)) newRacks.set(rack, []);
      newRacks.get(rack)!.push({ row: +match[2], col: +match[3], c: cell });
    }
    const old = JSON.stringify(cell.inventory);
    if (state)
      cell.inventory = { state: state as 1 | 2 | 3 | 4, name, sku, qty };
    else delete cell.inventory;
    if (!found || old !== JSON.stringify(cell.inventory)) changed++;
  });
  if (!seen.size) throw Error("表内没有货位");
  if (objects.length + newRacks.size > 500) throw Error("组件总数不能超过 500");
  let z = behind(objects) + 3;
  for (const [id, items] of newRacks) {
    const c = Math.max(...items.map((a) => a.col)),
      r = Math.max(...items.map((a) => a.row));
    objects.push({
      id,
      t: 0,
      name: "A" + String(id).padStart(2, "0"),
      x: 0,
      z,
      w: c * 1.5,
      h: +(r * 1.1).toFixed(2),
      d: 1.35,
      r,
      c,
      angle: 0,
      cells: items.map((v) => ({ ...v.c, i: (v.row - 1) * c + v.col - 1 })),
    });
    z += 3;
  }
  return { objects, changed, created: newRacks.size };
}
