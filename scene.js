import { equipment } from "./equipment";
import { addAsset, assetStatus, pruneAssets } from "./assets";
import { mountTags } from "./tags";
import { zoneId } from "./zones";
import { colors, status } from "./inventory";
import { axis } from "./rack";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
const canvas = document.querySelector("canvas"),
  renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true }),
  scene = new T.Scene(),
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 500);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const sun = new T.DirectionalLight(0xfff6ed, 2.05);
sun.position.set(-6, 12, 7);
scene.add(sun, new T.HemisphereLight(0xf6faff, 0xc8d3eb, 1.83));
const cube = new T.BoxGeometry(),
  materials = {},
  blue = 0x1464ff,
  steel = 0x204578,
  orange = 0xff7416,
  silver = 0xc1cddd;
const shadow = document.createElement("canvas");
shadow.width = shadow.height = 128;
const ctx = shadow.getContext("2d");
ctx.filter = "blur(10px)";
ctx.fillStyle = "#132644";
ctx.fillRect(16, 16, 96, 96);
const shade = new T.MeshBasicMaterial({
  map: new T.CanvasTexture(shadow),
  transparent: true,
  opacity: 0.32,
  depthWrite: false,
});
const plane = new T.PlaneGeometry();
const signs = new Map();
function sign(name) {
  if (!signs.has(name)) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 112;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, 256, 112);
    ctx.fillStyle = "#143f87";
    ctx.fillRect(5, 5, 246, 102);
    ctx.fillStyle = "white";
    ctx.font = "bold 80px Arial";
    ctx.textAlign = "center";
    ctx.fillText(name, 128, 85, 225);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    signs.set(name, new T.MeshBasicMaterial({ map }));
  }
  return new T.Mesh(plane, signs.get(name));
}
export function model(
  o,
  active = false,
  picks = [],
  thumb = false,
  managing = false,
  heat = 0,
) {
  const g = new T.Group(),
    { w, h, d, t, r, c } = o;
  const tagItems = [];
  g.userData.o = o;
  function box(x, y, z, a, b, e, k, id) {
    const m = new T.Mesh(
      cube,
      (materials[k] ??= new T.MeshLambertMaterial({ color: k })),
    );
    m.position.set(x, y, z);
    m.scale.set(a, b, e);
    m.userData.id = id;
    g.add(m);
    return m;
  }
  const sides = [-1, 1];
  function carton(x, y, z, a, b, e, id) {
    box(x, y + b / 2, z, a, b, e, 0xd69b61, id);
    box(x, y + b, z, a * 0.15, 0.009, e + 0.004, 0xf2c993, id);
    box(x, y + b * 0.86, z + e / 2, a * 0.15, b * 0.28, 0.01, 0xf0c994, id);
    box(
      x - a * 0.23,
      y + b * 0.56,
      z + e / 2,
      a * 0.29,
      b * 0.29,
      0.012,
      0xfffaf1,
      id,
    );
    for (let i = 0; i < 6; i++)
      box(
        x - a * (0.33 - i * 0.04),
        y + b * 0.56,
        z + e / 2 + 0.008,
        a * (i % 2 ? 0.012 : 0.026),
        b * 0.16,
        0.005,
        0x494444,
        id,
      );
  }
  if (o.asset) {
    if (
      !addAsset(g, o.asset, o, () =>
        window.dispatchEvent(new Event("asset-ready")),
      )
    )
      box(0, h / 2, 0, w, h, d, 0xb0bccc);
  } else if (o.kind !== undefined) equipment(o, box);
  else if (!t) {
    const X = axis(o, "w"),
      Y = axis(o, "h"),
      step = h - Y[r - 1];
    if (!thumb) {
      const plate = sign(o.name);
      plate.position.set(w / 2 + 0.07, h - step / 2 + 0.14, 0);
      plate.rotation.y = Math.PI / 2;
      plate.scale.set(d * 0.88, Math.min(step * 0.72, d * 0.4), 1);
      g.add(plate);
    }
    for (let j = 0; j <= r; j++) {
      let y = 0.14 + Y[j];
      if (j === r) {
        box(0, y, 0, w, 0.065, d, silver);
        for (let i = 0; i < 16; i++)
          box((i / 16 - 0.5) * w, y + 0.035, 0, 0.016, 0.012, d, 0xe5ecf7);
      }
      for (let side of sides) {
        if (j === r) box(0, y, (side * d) / 2, w, 0.12, 0.08, orange);
        else
          for (const cell of o.cells.filter((v) => Math.floor(v.i / c) === j)) {
            const l = X[cell.i % c],
              right = X[(cell.i % c) + cell.n];
            box(
              (l + right - w) / 2,
              y,
              (side * d) / 2,
              right - l,
              0.12,
              0.08,
              orange,
              cell.i,
            );
          }
      }
    }
    for (let s of sides) {
      for (let q of sides) {
        const x = (s * w) / 2,
          z = (q * d) / 2;
        box(x, 0.19, z, 0.16, 0.24, 0.165, 0xffb327);
        box(x, 0.235, z, 0.166, 0.042, 0.17, 0x243647);
        box(x, h + 0.32, z, 0.14, 0.036, 0.14, 0x142846);
        for (const a of sides)
          box(x + a * 0.085, 0.095, z, 0.031, 0.04, 0.031, 0x7890a8);

        box(
          (s * w) / 2,
          (h + 0.32) / 2,
          (q * d) / 2,
          0.115,
          h + 0.32,
          0.12,
          steel,
        );
        box((s * w) / 2, 0.04, (q * d) / 2, 0.24, 0.08, 0.24, steel);
        for (let j = 1; j < h * 5; j++)
          box(
            (s * w) / 2,
            j * 0.2,
            (q * d) / 2 + 0.061,
            0.04,
            0.067,
            0.005,
            0x102442,
          );
      }
      for (let j = 0; j < r; j++) {
        box(
          (s * w) / 2,
          0.14 + (Y[j] + Y[j + 1]) / 2,
          0,
          0.06,
          0.065,
          Math.hypot(Y[j + 1] - Y[j], d),
          steel,
        ).rotation.x = (j % 2 ? 1 : -1) * Math.atan((Y[j + 1] - Y[j]) / d);
        box((s * w) / 2, 0.14 + Y[j], 0, 0.09, 0.1, d, steel);
      }
    }
    for (const cell of o.cells) {
      const { i, n, rows = 1 } = cell;
      const row = Math.floor(i / c),
        col = i % c,
        a = X[col + n] - X[col],
        x = X[col] + (a - w) / 2,
        y = 0.14 + Y[row],
        step = Y[row + rows] - Y[row],
        sel = picks.includes(i);

      box(x, y, 0, a - 0.025, 0.07, d, sel ? blue : silver, i);
      if (!thumb && cell.tag) {
        tagItems.push({ c: cell, x, y, w: a });
        if (cell.tag.lit) {
          for (const side of sides)
            box(
              x + side * (a / 2 - 0.028),
              y + step / 2,
              d / 2 + 0.086,
              0.05,
              step,
              0.034,
              0xff3420,
              i,
            );
          box(x, y + step - 0.06, d / 2 + 0.086, a, 0.06, 0.034, 0xff3420, i);
        }
      } else if (!thumb && a > 0.35) {
        box(x, y, d / 2 + 0.044, 0.28, 0.087, 0.01, 0xfaf9eb, i);
        for (let j = 0; j < 5; j++)
          box(
            x - 0.09 + j * 0.04,
            y,
            d / 2 + 0.051,
            j % 2 ? 0.012 : 0.024,
            0.05,
            0.005,
            0x223651,
            i,
          );
      }
      if (!thumb) {
        const hit = box(
          x,
          y + step / 2,
          0,
          a - 0.02,
          step - 0.1,
          d + 0.08,
          blue,
          i,
        );
        hit.material = sel ? highlight : invisible;
        if (managing) {
          const level =
            heat && !cell.inventory?.qty
              ? 0
              : Math.min(
                  4,
                  Math.ceil((4 * (cell.inventory?.qty || 0)) / (heat || 1)),
                );
          const color = heat ? palette[level] : colors[status(cell)];
          box(x, y + 0.12, d / 2 + 0.065, a - 0.06, 0.13, 0.04, color, i);
          if (heat && sel) {
            for (const side of sides) {
              box(
                x + side * (a / 2 - 0.035),
                y + step / 2,
                d / 2 + 0.09,
                0.045,
                step,
                0.02,
                0x16376b,
                i,
              );
              box(
                x,
                y + step / 2 + side * (step / 2 - 0.03),
                d / 2 + 0.09,
                a,
                0.045,
                0.02,
                0x16376b,
                i,
              );
            }
          }
          hit.material = heat
            ? thermal[level]
            : sel
              ? selectedBin
              : tints[status(cell)];
        }
        if (
          managing ? status(cell) === 1 : o.stock && (i + o.id * 3) % 5 !== 0
        ) {
          let count = n * (i % 3 === 1 ? 2 : 1);
          for (let k = 0; k < count; k++)
            carton(
              x + a * ((k + 0.5) / count - 0.5) * 0.89,
              y + 0.04,
              0.015,
              (a / count) * 0.82,
              step * (i % 3 === 1 ? 0.57 : 0.71),
              d * 0.86,
              i,
            );
        }
      }
    }
  } else if (t === 1) {
    box(0, h / 2, 0, w, h, d, steel);
    box(0, 0.04, 0, w * 2, 0.08, d * 2, steel);
    for (let j = 0.2; j < h; j += 0.2)
      box(0, j, d / 2, 0.05, 0.09, 0.01, 0x071c34);
  } else if (o.beam) {
    box(0, h / 2, 0, w, h, d, 0xf48325);
  } else if (t === 2) {
    box(0, h / 2, 0, w, h, d, silver);
    for (let s of sides) box(0, h / 2, (d * s) / 2, w, h, 0.05, 0x93a6bf);
  } else if (t === 3) {
    for (let j = -3; j <= 3; j++)
      box(0, h * 0.88, (j * d) / 7, w, h * 0.24, d / 9, blue);
    for (let s of [-1, 0, 1])
      box(s * w * 0.42, h * 0.38, 0, w * 0.14, h * 0.76, d, steel);
  } else if (t === 4) carton(0, 0, 0, w, h, d);
  else if (t === 6) {
    box(0, h / 2, 0, w, h, d, 0x94a5bb);
    box(0, h, 0, w, 0.035, d + 0.02, 0x536d8e);
  } else if (t === 7 || t === 8) {
    const a = Math.min(0.11, w / 5),
      frame = t === 7 ? 0x394f6d : 0x2978bf;
    for (const side of sides)
      box((side * (w - a)) / 2, h / 2, 0, a, h, d, frame);
    box(0, h - a / 2, 0, w, a, d, frame);
    if (t === 8) {
      box(0, h * 0.18, 0, w, h * 0.36, d, 0x94a5bb);
      box(0, h * 0.65, 0, w - a * 2, h * 0.58, d * 0.5, 0x92dafa);
      box(0, h * 0.65, 0, a, h * 0.6, d, frame);
      box(0, h * 0.35, 0, w, a, d, frame);
    } else {
      for (const side of sides) {
        box(
          (side * (w - 2 * a)) / 4,
          (h - a) / 2,
          0,
          (w - 2 * a) * 0.49,
          h - a,
          d * 0.55,
          0xbccbdd,
        );
        box(
          (side * (w - 2 * a)) / 4,
          h * 0.65,
          0,
          (w - 2 * a) * 0.31,
          h * 0.25,
          d * 0.62,
          0x72b2de,
        );
        box(
          side * w * 0.06,
          h * 0.42,
          d * 0.32,
          a * 0.4,
          h * 0.14,
          d * 0.18,
          frame,
        );
      }
      box(0, 0.02, 0, w, 0.04, d, orange);
    }
  } else if (t === 11 && o.outline) {
    const points = o.outline.map(([x, z]) => new T.Vector2(x * w, -z * d));
    const geo = new T.ShapeGeometry(new T.Shape(points));
    const color = new T.Color(o.color || "#6ba7ff");
    const mesh = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({
        color: color.clone().lerp(new T.Color(0xffffff), 0.55),
        side: T.DoubleSide,
      }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = -0.016;
    mesh.userData.owned = true;
    g.add(mesh);
    points.forEach((p, i) => {
      const q = points[(i + 1) % points.length];
      box(
        (p.x + q.x) / 2,
        -0.013,
        -(p.y + q.y) / 2,
        p.distanceTo(q),
        0.002,
        active ? 0.075 : 0.035,
        active ? blue : color.getHex(),
      ).rotation.y = Math.atan2(q.y - p.y, q.x - p.x);
    });
  } else if (t >= 9) {
    const y = t === 9 ? -0.024 : t === 10 ? -0.008 : -0.016;
    const color = new T.Color(o.color || "#cbd5e1");
    box(
      0,
      y,
      0,
      w,
      0.002,
      d,
      color.clone().lerp(new T.Color(0xffffff), 0.53).getHex(),
    );
    for (const side of sides) {
      box(0, y + 0.002, side * (d / 2 - 0.02), w, 0.002, 0.04, color.getHex());
      box(side * (w / 2 - 0.02), y + 0.002, 0, 0.04, 0.002, d, color.getHex());
    }
    if (t === 10)
      for (let i = 0.3; i < w; i += 0.7)
        box(i - w / 2, y + 0.002, 0, 0.3, 0.002, 0.065, 0xffffff);
    if (t === 11) {
      const label = sign(o.name);
      label.rotation.x = -Math.PI / 2;
      label.position.set(-w * 0.32, y + 0.003, -d / 2 + Math.min(0.5, d * 0.4));
      const size = Math.min(w * 0.32, d * 1.6, 1.8);
      label.scale.set(size, size * 0.43, 1);
      g.add(label);
    }
  } else {
    for (let s of sides) {
      box((s * w) / 2, h / 2, 0, d, h, d, 0xffb000);
      box((s * w) / 2, 0.04, 0, d * 2, 0.08, d * 2, orange);
    }
    for (let y of [0.4, 1]) box(0, h * y, 0, w, d, d, 0xffb000);
  }
  if (!thumb) {
    const sh = new T.Mesh(plane, shade);
    sh.rotation.x = -Math.PI / 2;
    sh.scale.set(w * 1.45 + 0.4, d * 1.65 + 0.7, 1);
    sh.position.y = 0.008 - (o.y || 0);
    if (t < 9) g.add(sh);
    if (active && !o.outline)
      for (let s of sides) {
        box(0, 0.02, s * (d / 2 + 0.2), w + 0.43, 0.03, 0.04, blue);
        box(s * (w / 2 + 0.2), 0.02, 0, 0.04, 0.03, d + 0.4, blue);
        for (let q of sides)
          box(
            q * (w / 2 + 0.2),
            0.04,
            s * (d / 2 + 0.2),
            0.14,
            0.08,
            0.14,
            blue,
          );
      }
    g.position.set(o.x, o.y || 0, o.z);
    g.rotation.y = (o.angle * Math.PI) / 180;
  }
  mountTags(g, o, tagItems);
  return g;
}
const highlight = new T.MeshBasicMaterial({
    color: blue,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  }),
  invisible = new T.MeshBasicMaterial({ visible: false });
export function preview(o) {
  const g = model(o, false, [], true);
  scene.add(g);
  renderer.setSize(200, 150, false);
  camera.position.set(-6, 4, 10);
  camera.lookAt(0, o.h / 2, 0);
  camera.zoom =
    1 / Math.max(o.h * 0.65 + o.d * 0.24, (o.w + 0.55 * o.d) * 0.45);
  camera.left = -4 / 3;
  camera.right = 4 / 3;
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  canvas.dataset.calls = renderer.info.render.calls;
  scene.remove(g);
  return canvas.toDataURL();
}
export const controls = new OrbitControls(camera, canvas),
  root = new T.Group(),
  grid = new T.GridHelper(200, 200, 0xbfcadc, 0xd2dae6);
controls.maxPolarAngle = Math.PI / 2;
controls.minZoom = 0.04;
controls.maxZoom = 12;
export let annotate = () => {};
export function onRender(fn) {
  annotate = fn;
}
export function render() {
  renderer.render(scene, camera);
  canvas.dataset.calls = renderer.info.render.calls;
  annotate();
}
let lastView = "iso";
export function fit(view = "iso") {
  lastView = view;
  controls.enableRotate = view !== "top";
  const bounds = new T.Box3().setFromObject(root),
    center = bounds.getCenter(new T.Vector3());
  controls.target.copy(center);
  camera.position.copy(center).add(
    new T.Vector3(
      ...{
        iso: [30, 29, 43],
        top: [0, 60, 0.001],
        front: [0, 0, 60],
        side: [60, 0, 0],
      }[view],
    ),
  );
  camera.zoom = 1;
  controls.update();
  camera.updateMatrixWorld();
  const b = new T.Box3();
  const size = new T.Vector3();
  b.makeEmpty();
  root.children.forEach((g) =>
    g.children.forEach((m) => {
      if (m.material !== shade)
        b.union(
          new T.Box3().setFromObject(m).applyMatrix4(camera.matrixWorldInverse),
        );
    }),
  );
  b.getSize(size);
  camera.zoom = Math.min(
    (camera.right * 1.82) / (size.x || 12),
    (camera.top * 1.5) / (size.y || 10),
  );
  camera.updateProjectionMatrix();
  render();
}
export function init() {
  scene.add(grid, root);
  controls.addEventListener("change", render);
  new ResizeObserver(() => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.right = w / 100;
    camera.left = -w / 100;
    camera.top = h / 100;
    camera.bottom = -h / 100;
    fit(lastView);
    canvas.dataset.ready = "true";
  }).observe(canvas);
}
export function zoom(f) {
  camera.zoom = T.MathUtils.clamp(camera.zoom * f, 0.04, 12);
  camera.updateProjectionMatrix();
  render();
}
const ray = new T.Raycaster(),
  floor = new T.Plane(new T.Vector3(0, 1, 0), 0);
export function point(e) {
  const b = canvas.getBoundingClientRect();
  ray.setFromCamera(
    {
      x: (2 * (e.clientX - b.left)) / b.width - 1,
      y: 1 - (2 * (e.clientY - b.top)) / b.height,
    },
    camera,
  );
  if (Math.abs(ray.ray.direction.y) < 0.01) {
    const v = ray.ray.origin.clone();
    v.y = 0;
    return v.addScaledVector(
      ray.ray.direction,
      controls.target.clone().sub(v).dot(ray.ray.direction),
    );
  }
  return ray.ray.intersectPlane(floor, new T.Vector3());
}
export function hit() {
  const hit = ray
    .intersectObject(root)
    .find((v) => v.object.material !== shade);
  if (!hit) return;
  let owner = hit.object;
  while (owner.parent && owner.parent !== root) owner = owner.parent;
  if (owner.userData.o?.asset) return { parent: owner, userData: {} };
  if (hit.object.userData.labelIds)
    return {
      parent: hit.object.parent,
      userData: {
        id: hit.object.userData.labelIds[Math.floor(hit.faceIndex / 2)],
      },
    };
  if (hit.instanceId === undefined) return hit.object;
  return {
    parent: hit.object.parent,
    userData: { id: hit.object.userData.ids[hit.instanceId] },
  };
}
export function inside(left, top, right, bottom) {
  const b = canvas.getBoundingClientRect();
  return root.children
    .filter((g) => {
      const v = new T.Vector3(0, g.userData.o.h / 2, 0)
        .add(g.position)
        .project(camera);
      const x = b.left + ((1 + v.x) * b.width) / 2,
        y = b.top + ((1 - v.y) * b.height) / 2;
      return x >= left && x <= right && y >= top && y <= bottom;
    })
    .map((g) => g.userData.o);
}

export const palette = ["#cad5e3", "#54bce7", "#58ca95", "#ffb434", "#e74b39"];
const thermal = palette.map(
  (color) =>
    new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
);
const tints = colors.map(
  (color) =>
    new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }),
);
const selectedBin = new T.MeshBasicMaterial({
  color: 0xffda35,
  transparent: true,
  opacity: 0.61,
  depthWrite: false,
});
export function face(o) {
  fit("front");
  const v = new T.Vector3(0, 0, 60).applyAxisAngle(
    new T.Vector3(0, 1, 0),
    (o.angle * Math.PI) / 180,
  );
  camera.position.copy(controls.target).add(v);
  camera.zoom = Math.min(
    (2 * camera.right * 0.81) / (o.w + 0.4),
    (2 * camera.top * 0.7) / (o.h + 0.4),
    12,
  );
  camera.updateProjectionMatrix();
  controls.update();
  render();
}
const opaque = new T.MeshStandardMaterial({ roughness: 0.68, metalness: 0.12 });
export function batch(g) {
  const buckets = new Map();
  for (const m of [...g.children]) {
    if (m.geometry !== cube) continue;
    const key = m.material.isMeshLambertMaterial ? opaque : m.material;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(m);
    g.remove(m);
  }
  for (const [material, items] of buckets) {
    const inst = new T.InstancedMesh(cube, material, items.length);
    inst.userData.ids = items.map((m) => m.userData.id);
    items.forEach((m, i) => {
      m.updateMatrix();
      inst.setMatrixAt(i, m.matrix);
      if (material === opaque) inst.setColorAt(i, m.material.color);
    });
    g.add(inst);
  }
  return g;
}
let cache = new Map();
export function updateScene(
  objects,
  group,
  current,
  picks,
  managing,
  heat = 0,
) {
  const next = new Map(),
    selected = new Set(group);
  pruneAssets(objects);
  root.clear();
  for (const o of objects) {
    const active = selected.has(o),
      cells = o === current ? picks : [];
    const key = JSON.stringify([
      o,
      active,
      cells,
      managing,
      heat,
      zoneId(o),
      assetStatus(o.asset),
    ]);
    let entry = cache.get(o.id);
    if (entry?.key === key) cache.delete(o.id);
    else
      entry = { key, g: batch(model(o, active, cells, false, managing, heat)) };
    const g = entry.g;
    g.userData.o = o;
    g.position.set(o.x, o.y || 0, o.z);
    next.set(o.id, entry);
    root.add(g);
  }
  for (const { g } of cache.values())
    for (const m of g.children)
      if (m.isInstancedMesh) m.dispose();
      else if (m.userData.owned) {
        m.geometry.dispose();
        m.material.map?.dispose();
        m.material.dispose();
      }
  cache = next;
  const names = new Set(objects.map((o) => o.name));
  for (const [name, mat] of signs)
    if (!names.has(name)) {
      mat.map.dispose();
      mat.dispose();
      signs.delete(name);
    }
}

export function project(x, z, y = 0) {
  const v = new T.Vector3(x, y, z).project(camera);
  return [
    ((1 + v.x) * canvas.clientWidth) / 2,
    ((1 - v.y) * canvas.clientHeight) / 2,
  ];
}
