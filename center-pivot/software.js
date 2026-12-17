// Orthographic fallback for embedded browsers without WebGL 2.
import { Matrix4, Color } from "three";
export function software(canvas) {
  const ctx = canvas.getContext("2d"),
    cached = new WeakMap();
  let image, depth;
  function render(scene, camera) {
    const w = canvas.width,
      h = canvas.height;
    if (!w || !h) return;
    if (image?.width !== w || image?.height !== h) {
      image = ctx.createImageData(w, h);
      depth = new Float32Array(w * h);
    }
    const buf = image.data;
    buf.fill(0);
    depth.fill(Infinity);
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    const projection = new Matrix4().multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    const mat = new Matrix4(),
      rgb = new Color();
    function draw(obj) {
      const geo = obj.geometry,
        pos = geo.attributes.position,
        idx = geo.index?.array,
        uv = geo.attributes.uv?.array,
        m = obj.material;
      const t = mat.multiplyMatrices(projection, obj.matrixWorld).elements;
      let record = cached.get(obj);
      if (!record) {
        record = { vertices: new Float32Array(pos.count * 3) };
        if (m.map) {
          const pic = m.map.image;
          record.tex = pic
            .getContext("2d")
            .getImageData(0, 0, pic.width, pic.height);
        }
        cached.set(obj, record);
      }
      const { vertices: p, tex } = record;
      rgb.copy(m.color).convertLinearToSRGB();
      for (let k = 0; k < p.length; k += 3) {
        const x = pos.array[k],
          y = pos.array[k + 1],
          z = pos.array[k + 2];
        p[k] = ((1 + t[0] * x + t[4] * y + t[8] * z + t[12]) * w) / 2;
        p[k + 1] = ((1 - t[1] * x - t[5] * y - t[9] * z - t[13]) * h) / 2;
        p[k + 2] =
          ((t[2] * x + t[6] * y + t[10] * z + t[14]) * w * camera.zoom * 2000) /
          (camera.right - camera.left);
      }
      const count = idx ? idx.length : pos.count;
      for (let i = 0; i < count; i += 3) {
        const a = idx ? idx[i] : i,
          b = idx ? idx[i + 1] : i + 1,
          c = idx ? idx[i + 2] : i + 2;
        const x = p[3 * a],
          y = p[3 * a + 1],
          z = p[3 * a + 2];
        const dx = p[3 * b] - x,
          dy = p[3 * b + 1] - y,
          dz = p[3 * b + 2] - z;
        const ex = p[3 * c] - x,
          ey = p[3 * c + 1] - y,
          ez = p[3 * c + 2] - z;
        const det = dx * ey - dy * ex;
        if (det >= -0.001) continue;
        const nx = dy * ez - dz * ey,
          ny = dz * ex - dx * ez;
        const light = Math.max(
          0.4,
          0.72 +
            (-0.23 * nx - 0.42 * ny - 0.26 * det) / Math.hypot(nx, ny, det),
        );
        const x0 = Math.max(0, Math.ceil(x + Math.min(0, dx, ex))),
          x1 = Math.min(w - 1, x + Math.max(0, dx, ex));
        const y0 = Math.max(0, Math.ceil(y + Math.min(0, dy, ey))),
          y1 = Math.min(h - 1, y + Math.max(0, dy, ey));
        for (let row = y0; row <= y1; row++)
          for (let col = x0; col <= x1; col++) {
            const u = ((col - x) * ey - (row - y) * ex) / det;
            if (u < 0 || u > 1) continue;
            const v = (dx * (row - y) - dy * (col - x)) / det;
            if (v < 0 || u + v > 1) continue;
            const d = z + u * dz + v * ez,
              j = row * w + col;
            if (d >= depth[j]) continue;
            depth[j] = d;
            let r = 255 * rgb.r,
              g = 255 * rgb.g,
              bl = 255 * rgb.b;
            if (tex && uv) {
              const s = (1 - u - v) * uv[2 * a] + u * uv[2 * b] + v * uv[2 * c];
              const f =
                (1 - u - v) * uv[2 * a + 1] +
                u * uv[2 * b + 1] +
                v * uv[2 * c + 1];
              const off =
                4 *
                (Math.round((1 - f) * (tex.height - 1)) * tex.width +
                  Math.round(s * (tex.width - 1)));
              r = tex.data[off];
              g = tex.data[off + 1];
              bl = tex.data[off + 2];
            }
            const l = light * (m.transparent ? 0.25 : 1);
            buf[j * 4] = r * l;
            buf[j * 4 + 1] = g * l;
            buf[j * 4 + 2] = bl * l;
            buf[j * 4 + 3] = m.transparent ? 125 : 255;
          }
      }
    }
    // Prioritize selected solids over the translucent context.
    for (const transparent of [false, true]) {
      scene.traverseVisible((o) => {
        if (o.isMesh && o.material.transparent === transparent) draw(o);
      });
      if (!transparent)
        for (let k = 0; k < depth.length; k++)
          if (depth[k] < Infinity) depth[k] = -Infinity;
    }
    ctx.putImageData(image, 0, 0);
  }
  return {
    render,
    setPixelRatio() {},
    setSize(w, h) {
      canvas.width = w;
      canvas.height = h;
    },
  };
}
