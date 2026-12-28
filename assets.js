import * as T from "three";
const assets = new Map();
export function assetStatus(src) {
  return assets.get(src)?.state;
}
export async function prepare(src) {
  if (assets.has(src)) return assets.get(src).promise;
  const item = { state: "加载中" };
  assets.set(src, item);
  item.promise = (async () => {
    try {
      const data = Uint8Array.from(atob(src), (v) => v.charCodeAt(0));
      const manager = new T.LoadingManager();
      manager.setURLModifier((url) => {
        if (!/^(data:|blob:)/i.test(url)) throw Error("仅支持内嵌资源");
        return url;
      });
      const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
      const { scene } = await new GLTFLoader(manager).parseAsync(
        data.buffer,
        "",
      );
      const bounds = new T.Box3().setFromObject(scene),
        size = bounds.getSize(new T.Vector3());
      if (bounds.isEmpty() || !Number.isFinite(size.length()) || !size.length())
        throw Error();
      const container = new T.Group();
      container.add(scene);
      const pivot = bounds.getCenter(new T.Vector3());
      pivot.y = bounds.min.y;
      scene.position.sub(pivot);
      item.size = size
        .toArray()
        .map((v) => Math.max(0.1, Math.min(50, +v.toFixed(3))));
      container.scale.set(...size.toArray().map((v) => (v > 0 ? 1 / v : 1)));
      item.model = container;
      item.state = "已加载";
      return item.size;
    } catch {
      item.state = "模型不可用";
      throw Error("无法解析，请使用内嵌资源、未压缩的 GLB 或 glTF 模型");
    }
  })();
  return item.promise;
}
export function addAsset(g, src, o, refresh) {
  const item = assets.get(src);
  if (!item) {
    prepare(src).then(refresh, refresh);
    return false;
  }
  if (!item.model) return false;
  const copy = item.model.clone();
  copy.scale.multiply(new T.Vector3(o.w, o.h, o.d));
  g.add(copy);
  return true;
}
export function pruneAssets(objects) {
  const used = new Set(objects.map((o) => o.asset));
  for (const [src, item] of assets) {
    if (used.has(src) || item.state === "加载中") continue;
    item.model?.traverse((m) => {
      m.geometry?.dispose();
      for (const mat of [m.material].flat())
        if (mat) {
          for (const v of Object.values(mat)) if (v?.isTexture) v.dispose();
          mat.dispose();
        }
    });
    assets.delete(src);
  }
}
