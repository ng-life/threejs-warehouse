import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { batch, model } from "./scene";
import { destination, obstacles, route } from "./routing";
function forklift() {
  const root = new T.Group(),
    lift = new T.Group(),
    load = new T.Group();
  root.add(lift);
  lift.add(load);
  const yellow = 0xffa511,
    black = 0x202d3e;
  function box(x, y, z, w, h, d, color, parent = root) {
    const m = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshStandardMaterial({ color, roughness: 0.65 }),
    );
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  box(0, 0.29, -0.12, 0.82, 0.36, 1.27, yellow);
  box(0, 0.51, -0.57, 0.84, 0.32, 0.45, yellow);
  box(0, 0.36, -0.79, 0.78, 0.085, 0.04, black);
  box(0, 0.51, -0.12, 0.46, 0.12, 0.42, black);
  box(0, 0.71, -0.31, 0.45, 0.44, 0.08, black).rotation.x = -0.12;
  box(0, 0.69, 0.18, 0.055, 0.52, 0.055, black).rotation.x = -0.32;
  const wheel = new T.Mesh(
    new T.TorusGeometry(0.125, 0.025, 8, 24),
    new T.MeshStandardMaterial({ color: black }),
  );
  wheel.rotation.x = 1.18;
  wheel.position.set(0, 0.95, 0.1);
  root.add(wheel);
  for (const s of [-1, 1]) {
    for (const z of [-0.5, 0.34]) {
      for (const [r, w, col] of [
        [0.185, 0.145, 0x19202b],
        [0.092, 0.155, 0x9caec0],
      ]) {
        const m = new T.Mesh(
          new T.CylinderGeometry(r, r, w, 24),
          new T.MeshStandardMaterial({ color: col }),
        );
        m.rotation.z = Math.PI / 2;
        m.position.set(0.414 * s, 0.19, z);
        root.add(m);
      }
    }
    for (const z of [-0.35, 0.285])
      box(0.35 * s, 0.94, z, 0.045, 1.05, 0.05, black);
    box(0.31 * s, 0.86, 0.56, 0.065, 1.7, 0.09, black);
    box(0.25 * s, 0, 0.9, 0.075, 0.046, 0.72, black, lift);
    box(0.26 * s, 0.28, 0.61, 0.055, 0.57, 0.075, black, lift);
    box(0.31 * s, 0.54, -0.805, 0.115, 0.075, 0.03, 0xeb4d26);
    box(0.3 * s, 1.39, 0.341, 0.12, 0.075, 0.045, 0xfff4cc);
  }
  box(0, 1.48, -0.04, 0.84, 0.085, 0.86, yellow);
  box(0, 1.66, 0.56, 0.68, 0.06, 0.08, black);
  box(0, 0.14, 0.61, 0.66, 0.08, 0.07, black, lift);
  box(0, 0.075, 0.94, 0.76, 0.09, 0.58, 0xbb874c, load);
  box(0, 0.37, 0.94, 0.66, 0.5, 0.54, 0xd89f61, load);
  box(0, 0.375, 0.94, 0.078, 0.503, 0.545, 0xf9d490, load);
  box(0.2, 0.39, 1.215, 0.16, 0.1, 0.01, 0xfff8ee, load);
  lift.position.y = 0.17;
  return { root, lift, load };
}
function release(root, shared = false) {
  root.traverse((m) => {
    if (m.isInstancedMesh) m.dispose();
    if (m.geometry && (!shared || m.userData.owned)) {
      m.geometry.dispose();
      m.material?.map?.dispose();
      m.material?.dispose();
    }
  });
  root.clear();
}
export function createTwin(canvas, parts, onSelect, onProgress) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  const scene = new T.Scene(),
    world = new T.Group(),
    marks = new T.Group(),
    truck = forklift();
  const camera = new T.OrthographicCamera(-10, 10, 10, -10, 0.05, 3000);
  const eye = new T.PerspectiveCamera(68, 1, 0.04, 1800);
  const controls = new OrbitControls(camera, canvas);
  controls.maxPolarAngle = 1.48;
  controls.minZoom = 0.01;
  controls.maxZoom = 16;
  const sun = new T.DirectionalLight(0xfff4da, 2.25);
  sun.position.set(-6, 12, 7);
  const grid = new T.GridHelper(300, 300, 0x879cb4, 0xc4d2e0);
  grid.position.y = -0.003;
  scene.add(
    sun,
    new T.HemisphereLight(0xf8fcff, 0xd3e2fc, 1.65),
    world,
    marks,
    truck.root,
    grid,
  );
  for (const o of parts) world.add(batch(model(o, false, [], false, true)));
  const bounds = new T.Box3().setFromObject(world);
  if (bounds.isEmpty())
    bounds.setFromCenterAndSize(new T.Vector3(), new T.Vector3(7, 2, 6));
  const deposit = truck.load.clone();
  deposit.visible = false;
  scene.add(deposit);
  const dock = { x: bounds.max.x + 1.2, z: bounds.max.z + 1.2 };
  const blocked = obstacles(parts);
  const bay = new T.Mesh(
    new T.RingGeometry(0.89, 0.96, 6),
    new T.MeshBasicMaterial({ color: 0x356299, side: T.DoubleSide }),
  );
  bay.rotation.x = -Math.PI / 2;
  bay.position.set(dock.x, 0.019, dock.z);
  scene.add(bay);
  const floor = new T.Mesh(
    new T.PlaneGeometry(3000, 3000),
    new T.MeshBasicMaterial({ color: 0xe7edf5 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.05;
  scene.add(floor);
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.87, 32),
    new T.MeshBasicMaterial({
      color: 0x20324e,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.x = 0.7;
  shadow.position.set(0, 0.018, -0.14);
  truck.root.add(shadow);

  bounds.expandByPoint(new T.Vector3(dock.x + 1, 0, dock.z + 1));
  const center = bounds.getCenter(new T.Vector3());
  let walking = false,
    path = null,
    goal,
    paused = false,
    frame = 0,
    last = 0,
    elapsed = 0,
    segments = [],
    duration = 0,
    playing = false,
    drag = null,
    keys = new Set(),
    dirty = true;
  function render() {
    renderer.render(scene, walking ? eye : camera);
    dirty = false;
  }
  function home() {
    const size = bounds.getSize(new T.Vector3());
    camera.position.copy(center).add(new T.Vector3(200, 207, 326));
    controls.target.copy(center);
    controls.update();
    const b = bounds
      .clone()
      .applyMatrix4(camera.matrixWorldInverse)
      .getSize(new T.Vector3());
    camera.zoom = Math.min(
      (camera.right * 1.78) / b.x,
      (camera.top * 1.8) / b.y,
    );
    camera.updateProjectionMatrix();
    render();
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.left = -(camera.right = w / 100);
    camera.bottom = -(camera.top = h / 100);
    eye.aspect = w / h;
    eye.updateProjectionMatrix();
    home();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  controls.addEventListener("change", () => (dirty = true));
  resize();
  function resetTruck() {
    deposit.visible = false;
    truck.root.position.set(dock.x, 0, dock.z);
    truck.root.rotation.y = -Math.PI / 2;
    truck.lift.position.set(0, 0.17, 0);
    truck.load.visible = true;
    truck.load.scale.setScalar(1);
    elapsed = 0;
    playing = paused = false;
    dirty = true;
  }
  function plan(target) {
    release(marks);
    resetTruck();
    path = null;
    if (!target) return;
    goal = destination(target);
    goal.occupied = !!target.c.inventory?.qty;
    goal.depth = target.o.d;
    path = route(dock, goal, blocked);
    const marker = new T.Mesh(
      new T.RingGeometry(0.45, 0.56, 40),
      new T.MeshBasicMaterial({
        color: path ? 0x007e67 : 0xe04730,
        side: T.DoubleSide,
      }),
    );
    marker.rotation.x = -Math.PI / 2;
    marker.position.set(goal.x, 0.03, goal.z);
    marks.add(marker);
    const focus = new T.Mesh(
      new T.BoxGeometry(goal.width * 0.96, goal.height * 0.88, 0.055),
      new T.MeshBasicMaterial({
        color: 0xffc127,
        transparent: true,
        opacity: 0.62,
      }),
    );
    focus.rotation.y = goal.yaw;
    focus.position.set(
      goal.x + Math.sin(goal.yaw) * 0.99,
      goal.y + goal.height * 0.44,
      goal.z + Math.cos(goal.yaw) * 0.99,
    );
    marks.add(focus);
    if (!path) return null;
    let length = 0;
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i],
        len = Math.hypot(b.x - a.x, b.z - a.z);
      if (!len) continue;
      length += len;
      const line = new T.Mesh(
        new T.BoxGeometry(0.09, 0.022, len),
        new T.MeshBasicMaterial({ color: 0x006efa }),
      );
      line.position.set((a.x + b.x) / 2, 0.027, (a.z + b.z) / 2);
      line.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
      marks.add(line);
    }
    return length;
  }
  function play() {
    if (!path) return;
    resetTruck();
    segments = [];
    duration = 0;
    truck.load.scale.set(
      Math.min(1, goal.width / 0.84),
      Math.min(1, goal.height / 0.76),
      1,
    );
    function segment(label, time, run) {
      segments.push({ label, begin: duration, time, run });
      duration += time;
    }
    let yaw = truck.root.rotation.y;
    function turn(angle) {
      const start = yaw,
        delta = Math.atan2(Math.sin(angle - start), Math.cos(angle - start));
      segment(
        "转向",
        Math.max(0.08, Math.abs(delta) * 0.28),
        (t) => (truck.root.rotation.y = start + t * delta),
      );
      yaw += delta;
    }
    function drive(points, name) {
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1],
          b = points[i],
          dx = b.x - a.x,
          dz = b.z - a.z;
        turn(Math.atan2(dx, dz));
        segment(name, Math.max(0.1, Math.hypot(dx, dz) / 2.1), (t) =>
          truck.root.position.set(a.x + t * dx, 0, a.z + t * dz),
        );
      }
    }
    drive(path, "运送货物");
    turn(goal.yaw);
    segment(
      "举升货叉",
      0.75 + goal.y * 0.32,
      (t) => (truck.lift.position.y = 0.17 + (goal.y - 0.17) * t),
    );
    segment("移交货物", 0.85, (t) => (truck.lift.position.z = t * 0.56));
    segment("收回货叉", 0.65, (t) => {
      if (truck.load.visible && !goal.occupied) {
        truck.load.updateWorldMatrix(true, false);
        truck.load.matrixWorld.decompose(
          deposit.position,
          deposit.quaternion,
          deposit.scale,
        );
        deposit.visible = true;
      }
      truck.load.visible = false;
      truck.lift.position.z = 0.56 * (1 - t);
    });
    segment(
      "下降",
      0.75 + goal.y * 0.32,
      (t) => (truck.lift.position.y = goal.y + (0.17 - goal.y) * t),
    );
    drive([...path].reverse(), "空车返回");
    playing = true;
  }
  function walk(enabled) {
    walking = enabled;
    controls.enabled = !enabled;
    keys.clear();
    drag = null;
    if (enabled) {
      const p = path ? goal : dock;
      eye.position.set(p.x, 1.57, p.z);
      if (path)
        for (let d = 0.1; d < 1.31; d += 0.1) {
          const x = p.x - d * Math.sin(goal.yaw),
            z = p.z - d * Math.cos(goal.yaw);
          if (blocked(x, z, 0.26)) break;
          eye.position.set(x, 1.57, z);
        }
      eye.rotation.order = "YXZ";
      eye.rotation.set(
        -0.09,
        path
          ? goal.yaw - Math.PI
          : Math.atan2(dock.x - center.x, dock.z - center.z),
        0,
      );
    } else home();
    dirty = true;
  }
  const abort = new AbortController(),
    opt = { signal: abort.signal };
  window.addEventListener(
    "keydown",
    (e) => {
      if (walking && !e.target.matches("input,select")) keys.add(e.code);
    },
    opt,
  );
  window.addEventListener("keyup", (e) => keys.delete(e.code), opt);
  window.addEventListener("blur", () => keys.clear(), opt);
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      drag = { x: e.clientX, y: e.clientY, moved: false };
      canvas.setPointerCapture(e.pointerId);
    },
    opt,
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 2) drag.moved = true;
      if (walking) {
        eye.rotation.y -= dx * 0.005;
        eye.rotation.x = T.MathUtils.clamp(
          eye.rotation.x - dy * 0.005,
          -1.4,
          1.4,
        );
        dirty = true;
        drag.x = e.clientX;
        drag.y = e.clientY;
      }
    },
    opt,
  );
  canvas.addEventListener(
    "pointerup",
    (e) => {
      if (drag && !drag.moved && !walking && !playing) {
        const b = canvas.getBoundingClientRect(),
          ray = new T.Raycaster();
        ray.setFromCamera(
          {
            x: ((e.clientX - b.left) * 2) / b.width - 1,
            y: 1 - (2 * (e.clientY - b.top)) / b.height,
          },
          camera,
        );
        const hit = ray
          .intersectObject(world)
          .find(
            (v) =>
              (!v.object.parent.userData.o.t &&
                v.object.userData.ids?.[v.instanceId] != null) ||
              v.object.userData.labelIds,
          );
        if (hit) {
          const m = hit.object;
          onSelect(
            m.parent.userData.o.id,
            m.userData.ids?.[hit.instanceId] ??
              m.userData.labelIds[Math.floor(hit.faceIndex / 2)],
          );
        }
      }
      drag = null;
    },
    opt,
  );
  function tick(now) {
    const dt = Math.min(0.08, (now - last) / 1000);
    last = now;
    if (playing && !paused) {
      elapsed += dt;
      while (segments.length && elapsed >= segments[0].begin + segments[0].time)
        segments.shift().run(1);
      const s = segments[0];
      if (s) s.run((elapsed - s.begin) / s.time);
      else playing = false;
      onProgress(
        s?.label || "仿真完成",
        Math.min(100, Math.round((100 * elapsed) / duration)),
        playing,
      );
      dirty = true;
    }
    if (walking && keys.size) {
      const x = Number(keys.has("KeyD")) - Number(keys.has("KeyA")),
        z = Number(keys.has("KeyS")) - Number(keys.has("KeyW"));
      const v = new T.Vector3(x, 0, z)
        .normalize()
        .applyAxisAngle(new T.Vector3(0, 1, 0), eye.rotation.y)
        .multiplyScalar(dt * 2.6);
      const p = eye.position;
      if (!blocked(p.x + v.x, p.z, 0.23)) p.x += v.x;
      if (!blocked(p.x, p.z + v.z, 0.23)) p.z += v.z;
      dirty = true;
    }
    if (dirty) render();
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
  return {
    plan,
    home,
    play,
    walk,
    pause(value) {
      paused = value;
    },
    stop: resetTruck,
    destroy() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      abort.abort();
      controls.dispose();
      release(world, true);
      release(scene);
      renderer.dispose();
    },
  };
}
