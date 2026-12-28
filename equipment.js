export const catalog = [
  ["滚筒输送线", 4, 0.9, 1],
  ["AGV", 1.4, 0.46, 0.94],
  ["打包台", 2, 1.65, 0.85],
  ["周转箱", 0.8, 0.48, 0.6],
  ["建筑柱", 0.55, 5, 0.55],
  ["卷帘门", 4, 4, 0.32],
  ["防撞桩", 0.22, 1, 0.22],
  ["楼梯", 1.6, 2.4, 3.4],
];
export function equipment(o, box) {
  const { w, h, d } = o;
  const b = (x, y, z, a, l, c, color) =>
    box(x * w, y * h, z * d, a * w, l * h, c * d, color);
  const steel = 0x354966,
    light = 0xbac9d9,
    yellow = 0xffae17,
    blue = 0x1964cc,
    black = 0x1f2937;
  const sides = [-1, 1];
  switch (o.kind) {
    case 0:
      for (const s of sides) {
        b(0, 0.86, s * 0.46, 1, 0.19, 0.08, steel);
        for (const x of [-0.46, 0, 0.46]) {
          b(x, 0.4, s * 0.41, 0.025, 0.8, 0.09, light);
          b(x, 0.04, s * 0.41, 0.05, 0.08, 0.16, steel);
        }
      }
      for (let i = 0; i < 24; i++)
        b((i - 11.5) / 24, 0.92, 0, 0.034, 0.16, 0.84, light);
      break;
    case 1:
      b(0, 0.48, 0, 0.97, 0.65, 0.98, yellow);
      b(0, 0.87, 0, 0.86, 0.26, 0.86, steel);
      for (const s of sides) {
        b(0, 0.26, s * 0.49, 0.97, 0.17, 0.02, black);
        for (const x of [-0.3, 0.3])
          b(x, 0.15, s * 0.46, 0.16, 0.3, 0.08, black);
        b(s * 0.49, 0.52, 0, 0.02, 0.37, 0.68, black);
        b(s * 0.5, 0.59, 0, 0.012, 0.09, 0.47, 0x13ebce);
      }
      break;
    case 2:
      for (const x of sides) {
        for (const z of sides)
          b(x * 0.46, 0.25, z * 0.44, 0.04, 0.5, 0.08, steel);
        b(x * 0.46, 0.75, -0.43, 0.04, 0.5, 0.07, steel);
      }
      b(0, 0.5, 0, 1, 0.05, 1, 0xd19e67);
      b(0, 0.96, -0.31, 1, 0.06, 0.37, light);
      b(0.26, 0.72, -0.35, 0.28, 0.23, 0.05, black);
      b(0.26, 0.72, -0.32, 0.25, 0.2, 0.02, 0x52bce9);
      for (let i = 0; i < 3; i++)
        b(-0.36 + i * 0.15, 0.61, -0.22, 0.14, 0.17, 0.4, blue);
      break;
    case 3:
      b(0, 0.06, 0, 1, 0.12, 1, blue);
      for (const s of sides) {
        b(0, 0.5, s * 0.47, 1, 1, 0.06, blue);
        b(s * 0.47, 0.5, 0, 0.06, 1, 0.92, blue);
        b(0, 0.92, s * 0.49, 1, 0.1, 0.04, steel);
        b(s * 0.49, 0.8, 0, 0.03, 0.12, 0.42, steel);
      }
      break;
    case 4:
      b(0, 0.5, 0, 0.89, 1, 0.89, light);
      b(0, 0.08, 0, 1, 0.16, 1, yellow);
      for (const y of [0.04, 0.11]) b(0, y, 0, 1.01, 0.025, 1.01, black);
      break;
    case 5:
      for (const s of sides) b(0.475 * s, 0.5, 0, 0.05, 1, 0.8, steel);
      b(0, 0.95, 0, 1, 0.1, 1, blue);
      for (let i = 0; i < 18; i++)
        b(0, (i + 0.5) * 0.05, 0, 0.9, 0.05, 0.38, i % 2 ? 0xa2b4ca : light);
      b(0, 0.02, 0, 0.91, 0.04, 0.6, yellow);
      break;
    case 6:
      b(0, 0.5, 0, 0.7, 1, 0.7, yellow);
      b(0, 0.04, 0, 1, 0.08, 1, steel);
      for (const y of [0.62, 0.85]) b(0, y, 0, 0.72, 0.11, 0.72, black);
      break;
    case 7:
      for (let i = 0; i < 12; i++) {
        b(0, (i + 0.5) / 12, (5.5 - i) / 12, 1, 1 / 12, 1 / 12, steel);
        b(0, (i + 0.92) / 12, (5.5 - i) / 12, 1, 0.013, 1 / 12, light);
      }
  }
}
