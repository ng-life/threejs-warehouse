import * as T from "three";
import { code, labels, status } from "./inventory";
export function paintTag(ctx, x, y, w, h, o, c) {
  const lit = c.tag?.lit;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w / 360, h / 112);
  ctx.fillStyle = lit ? "#ff5038" : "#152434";
  ctx.fillRect(0, 0, 360, 112);
  ctx.fillStyle = lit ? "#fff1ca" : "#f4f6ed";
  ctx.fillRect(6, 6, 348, 100);
  ctx.fillStyle = "#101820";
  ctx.font = "bold 30px monospace";
  ctx.fillText(code(o, c), 15, 40, 245);
  ctx.font = "bold 20px sans-serif";
  ctx.fillText(c.inventory?.name || labels[status(c)], 15, 69, 220);
  ctx.font = "18px monospace";
  ctx.fillText(c.inventory?.sku || c.tag?.id || "未绑定", 15, 95, 224);
  ctx.textAlign = "right";
  ctx.font = "bold 43px sans-serif";
  ctx.fillText(String(c.inventory?.qty || 0), 341, 87, 108);
  ctx.beginPath();
  ctx.arc(329, 26, 11, 0, 2 * Math.PI);
  ctx.fillStyle = lit ? "#ff3622" : "#99a5a9";
  ctx.fill();
  ctx.restore();
}
// One atlas per rack keeps the number of draw calls independent of the label count.
export function mountTags(group, o, items) {
  if (!items.length) return;
  const cols = Math.ceil(Math.sqrt(items.length)),
    rows = Math.ceil(items.length / cols);
  const canvas = document.createElement("canvas"),
    width = items.length > 30 ? 180 : 360,
    height = (width * 112) / 360;
  canvas.width = cols * width;
  canvas.height = rows * height;
  const ctx = canvas.getContext("2d"),
    pos = [],
    uv = [],
    indices = [];
  items.forEach(({ c, x, y, w }, i) => {
    const a = i % cols,
      b = Math.floor(i / cols);
    paintTag(ctx, a * width, b * height, width, height, o, c);
    const half = Math.min(0.39, w * 0.45),
      h = (half * 112) / 360,
      z = o.d / 2 + 0.102;
    for (const [dx, dy] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      pos.push(x + dx * half, y + dy * h, z);
      uv.push((a + (dx + 1) / 2) / cols, 1 - (b + (1 - dy) / 2) / rows);
    }
    indices.push(...[0, 1, 2, 0, 2, 3].map((j) => 4 * i + j));
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const m = new T.Mesh(geometry, new T.MeshBasicMaterial({ map }));
  m.userData.owned = true;
  m.userData.labelIds = items.map((v) => v.c.i);
  group.add(m);
}
