import * as T from "three";
import { bounds } from "./drafting";
import { root } from "./scene";
export function walk(current) {
  const dialog = document.querySelector("#walk10"),
    canvas = dialog.querySelector("canvas");
  const scene = new T.Scene(),
    eye = new T.PerspectiveCamera(68, 1, 0.04, 350);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const items = root.children.map((g) => g.userData.o).filter((v) => v.t < 9);
  const world = root.clone();
  world.traverse((m) => {
    if (m.isMesh && !m.material.transparent) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
  const sun = new T.DirectionalLight(0xfff2d6, 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.025;
  Object.assign(sun.shadow.camera, {
    left: -22,
    right: 22,
    top: 22,
    bottom: -22,
    near: 0.1,
    far: 100,
  });
  sun.shadow.camera.updateProjectionMatrix();
  const ground = new T.Mesh(
    new T.PlaneGeometry(2400, 2400),
    new T.MeshStandardMaterial({ color: 0xc1cbd7, roughness: 0.85 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.04;
  ground.receiveShadow = true;
  const grid = new T.GridHelper(300, 150, 0x97a8ba, 0xb2bfcb);
  grid.position.y = -0.035;
  scene.background = new T.Color(0xe2edf9);
  scene.fog = new T.FogExp2(0xe2edf9, 0.022);
  scene.add(
    world,
    ground,
    grid,
    sun,
    sun.target,
    new T.HemisphereLight(0xf4faff, 0xa4acbb, 1.7),
  );
  const keys = new Set();
  let yaw = 0,
    pitch = 0,
    frame,
    last = performance.now(),
    pointer;
  function free(x, z) {
    return !items.some((o) => {
      if ((o.y || 0) > 1.85) return false;
      const a = (o.angle * Math.PI) / 180,
        c = Math.cos(a),
        s = Math.sin(a),
        dx = x - o.x,
        dz = z - o.z;
      return (
        Math.abs(dx * c - dz * s) < o.w / 2 + 0.24 &&
        Math.abs(dx * s + dz * c) < o.d / 2 + 0.24
      );
    });
  }
  let invalid = true;
  function reset() {
    const o = items.includes(current) ? current : items[0];
    yaw = ((o?.angle || 0) * Math.PI) / 180;
    pitch = -0.07;
    let x = 0,
      z = 0,
      found = false;
    for (const side of [0, Math.PI / 2, -Math.PI / 2, Math.PI]) {
      const angle = yaw + side;
      const span = (Math.abs(Math.sin(side)) > 0.5 ? o?.w : o?.d) || 1;
      for (let gap = 2.4; gap > 0.35; gap -= 0.2) {
        x = (o?.x || 0) + Math.sin(angle) * (span / 2 + gap);
        z = (o?.z || 0) + Math.cos(angle) * (span / 2 + gap);
        if (!free(x, z)) continue;
        let visible = true;
        for (let d = 0.3; d < gap - 0.25; d += 0.15)
          if (!free(x - d * Math.sin(angle), z - d * Math.cos(angle))) {
            visible = false;
            break;
          }
        if (visible) {
          yaw = angle;
          found = true;
          break;
        }
      }
      if (found) break;
    }
    if (!found) {
      yaw = 0;
      x = o?.x || 0;
      z = Math.max(...items.map((v) => bounds(v)[3])) + 2;
    }
    invalid = true;
    eye.position.set(x, 1.65, z);
  }
  function resize() {
    invalid = true;
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    eye.aspect = canvas.clientWidth / canvas.clientHeight;
    eye.updateProjectionMatrix();
  }
  function draw(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!invalid && !keys.size) {
      frame = requestAnimationFrame(draw);
      return;
    }
    invalid = false;
    const down = (k) => Number(keys.has(k));
    yaw += (down("ArrowLeft") - down("ArrowRight")) * dt * 1.7;
    const a = down("KeyD") - down("KeyA"),
      b = down("KeyW") - down("KeyS") + down("ArrowUp") - down("ArrowDown");
    const step =
      (dt * (keys.has("ShiftLeft") ? 4 : 1.9)) / Math.max(1, Math.hypot(a, b));
    const pos = eye.position,
      x = pos.x + (a * Math.cos(yaw) - b * Math.sin(yaw)) * step,
      z = pos.z - (a * Math.sin(yaw) + b * Math.cos(yaw)) * step;
    if (free(x, pos.z)) pos.x = x;
    if (free(pos.x, z)) pos.z = z;
    eye.rotation.set(pitch, yaw, 0, "YXZ");
    sun.target.position.copy(pos);
    sun.position.copy(pos).add(new T.Vector3(-12, 24, 9));
    dialog.querySelector("small").textContent =
      "X " + pos.x.toFixed(2) + "　Z " + pos.z.toFixed(2) + " m";
    renderer.render(scene, eye);
    frame = requestAnimationFrame(draw);
  }
  dialog.onkeydown = (e) => {
    if (e.code !== "Escape") {
      keys.add(e.code);
      if (e.code.startsWith("Arrow")) e.preventDefault();
    }
  };
  dialog.onkeyup = (e) => keys.delete(e.code);
  const clear = () => {
    keys.clear();
    pointer = null;
  };
  canvas.onpointerdown = (e) => {
    pointer = e;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!pointer) return;
    invalid = true;
    yaw -= (e.clientX - pointer.clientX) * 0.005;
    pitch = T.MathUtils.clamp(
      pitch - (e.clientY - pointer.clientY) * 0.005,
      -1.45,
      1.45,
    );
    pointer = e;
  };
  canvas.onlostpointercapture = () => (pointer = null);
  for (const b of dialog.querySelectorAll("[data-move]")) {
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      keys.add(b.dataset.move);
    };
    b.onlostpointercapture = () => keys.delete(b.dataset.move);
  }
  dialog.querySelector(".reset10").onclick = reset;
  dialog.onclose = () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
    window.removeEventListener("blur", clear);
    world.traverse((m) => {
      if (m.isInstancedMesh) m.dispose();
    });
    for (const m of [ground, grid]) {
      m.geometry.dispose();
      m.material.dispose();
    }
    sun.shadow.dispose();
    renderer.dispose();
  };
  dialog.showModal();
  reset();
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("blur", clear);
  frame = requestAnimationFrame(draw);
}
