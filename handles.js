import { project } from "./scene";
export function handles(o) {
  const [x, y] = project(o.x, o.z, (o.y || 0) + o.h * 0.6);
  return ["x", "y", "z"]
    .map((k, i) => {
      const [u, v] = project(
        o.x + (i === 0),
        o.z + (i === 2),
        (o.y || 0) + o.h * 0.6 + (i === 1),
      );
      const length = Math.hypot(u - x, v - y);
      if (length < 0.2) return "";
      const color = ["#ea4b48", "#009c68", "#1b6cff"][i];
      const a = (u - x) / length,
        b = (v - y) / length;
      return `<g data-axis="${k}" data-dx="${u - x}" data-dy="${v - y}"><line x1="${x}" y1="${y}" x2="${x + a * 65}" y2="${y + b * 65}" stroke="white" stroke-width="6"/><line x1="${x}" y1="${y}" x2="${x + a * 65}" y2="${y + b * 65}" stroke="${color}" stroke-width="3"/><circle cx="${x + a * 65}" cy="${y + b * 65}" r="12" fill="${color}" stroke="white" stroke-width="2"/><text font-size="12" font-weight="bold" text-anchor="middle" x="${x + a * 65}" y="${y + b * 65 + 4}" fill="white">${k.toUpperCase()}</text></g>`;
    })
    .join("");
}
