import { software } from "./software.js";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { STLLoader } from "three/addons/loaders/STLLoader.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
const $ = (s) => document.getElementById(s),
  v = (...args) => new T.Vector3(...args),
  canvas = $("scene");
const rails = RAILS_PAGE;
let lift = 0,
  unlock = 0;
if (rails) {
  document.title = "MadFACT · Two-rail holder";
  document.querySelector("header strong").textContent = "MADFACT / 10";
  $("gap").value = rails ? 195.12 : 193.12;
  $("other").href = "../portrait/";
  $("zip").href = "MadFACT-rails.zip?v=10";
  $("zip").insertAdjacentHTML(
    "beforebegin",
    '<a download href="Bearing-check-only.stl?v=10" id="bearingFile"></a><br><a download href="Horn-check-only.stl?v=10" id="checkFile"></a><br><a id="leftFile" download href="Left-bearing.stl?v=10"></a> · <a id="rightFile" download href="Right-drive.stl?v=10"></a><br>',
  );
  $("pdf").href = "Fit.txt?v=10";
  $("intro").insertAdjacentHTML("afterend", '<p id="testInfo" hidden style="color:#94e3d2;line-height:1.5"></p>');
  $("controls").insertAdjacentHTML(
    "beforebegin",
    '<label style="padding:8px 20px;background:#132535"><span id="motion"></span><output id="phase"></output><input type="range" min="0" max="100" value="0" id="lift"></label>',
  );
}
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-300, 300, 300, -300, 1, 4000);
const gl = canvas.getContext("webgl2", { antialias: true, alpha: true });
const renderer = gl
  ? new T.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true })
  : software(canvas);
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
const orbit = new OrbitControls(camera, canvas);
orbit.minZoom = 0.3;
orbit.maxZoom = 12;
scene.add(new T.HemisphereLight(0xeefaff, 0x9caab9, 1.75));
for (const [x, y, z, i] of [
  [-4, 7, 5, 2],
  [3, 4, -6, 2],
  [3, -1, 3, 0.55],
]) {
  const light = new T.DirectionalLight(0xffffff, i);
  light.position.set(x, y, z);
  scene.add(light);
}
const metal = 0xb5c7d4,
  ink = 0x202c39,
  cyan = 0x199e9b,
  orange = 0xf2a346,
  steel = 0x647889,
  red = 0xb73040;
const rotor = new T.Group();
scene.add(rotor);
let pending = false,
  selected = -1,
  fa = false,
  active = 0,
  part,
  shaft,
  span = 530;
const groups = [],
  items = [];
function group(id, turn, x = 0, y = 0, z = 0, slide = false) {
  part = new T.Group();
  part.userData = { id, delta: v(x, y, z), slide };
  groups.push(part);
  (turn ? rotor : scene).add(part);
  return part;
}
function mesh(geometry, color, x, y, z, metalness = 0) {
  const material = new T.MeshStandardMaterial({
    color,
    roughness: metalness ? 0.35 : 0.65,
    metalness,
  });
  const m = new T.Mesh(geometry, material);
  m.position.set(x, y, z);
  part.add(m);
  items.push(m);
  return m;
}
function box(x, y, z, w, h, d, c, r = 0) {
  return mesh(
    r ? new RoundedBoxGeometry(w, h, d, 3, r) : new T.BoxGeometry(w, h, d),
    c,
    x,
    y,
    z,
  );
}
function pin(x, y, z, r, h, c, axis = "x", segments = 48) {
  const m = mesh(new T.CylinderGeometry(r, r, h, segments), c, x, y, z, 0.4);
  if (axis === "x") m.rotation.z = Math.PI / 2;
  if (axis === "z") m.rotation.x = Math.PI / 2;
  return m;
}
function ring(x, y, z, outer, inner, len, c) {
  const s = new T.Shape();
  s.absarc(0, 0, outer, 0, Math.PI * 2, false);
  const h = new T.Path();
  h.absarc(0, 0, inner, 0, Math.PI * 2, true);
  s.holes.push(h);
  const m = mesh(
    new T.ExtrudeGeometry(s, {
      depth: len,
      bevelEnabled: false,
      curveSegments: 48,
    }),
    c,
    x - len / 2,
    y,
    z,
    0.37,
  );
  m.rotation.y = Math.PI / 2;
}
function decal(x, y, z, w, h, paint, back = false) {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = Math.round((640 * h) / w);
  paint(c.getContext("2d"), 640, c.height);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  const m = mesh(new T.PlaneGeometry(w, h), 0xffffff, x, y, z);
  m.material.map = tex;
  if (back) m.rotation.y = Math.PI;
  return m;
}
function wood(x, y, z, w, h, d) {
  let block = box(x, y, z, w, h, d, 0xffffff, 1.4);
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#c49563";
  ctx.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 512; j += 2) {
    ctx.beginPath();
    ctx.strokeStyle =
      "rgba(108,51,21," + (0.06 + 0.06 * Math.sin(j * 0.7)) + ")";
    for (let k = 0; k <= 512; k += 4)
      ctx.lineTo(
        j + 8 * Math.cos(k * 0.012 + j * 0.04) + 4 * Math.sin(k * 0.03),
        k,
      );
    ctx.stroke();
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  block.material.map = tex;
}
function printed(geo, c, x, y, z, rx, ry) {
  const m = mesh(geo, c, x, y, z);
  m.rotation.set(rx, ry, 0);
  return m;
}
const guides = [];
function guide(parent, a, b, move = false) {
  const geom = new T.BufferGeometry().setFromPoints([v(...a), v(...b)]);
  const l = new T.Line(
    geom,
    new T.LineDashedMaterial({
      color: 0xf5c98b,
      dashSize: 4,
      gapSize: 3,
      transparent: true,
      opacity: 0.82,
    }),
  );
  l.computeLineDistances();
  parent.add(l);
  guides.push({ l, move });
}
if (rails) guide(rotor, [-122, 0, 0], [-298, 0, 0]);
else guide(rotor, [-131, 0, 0], [-291, 0, 0], true);
guide(rotor, [88, 0, 0], [207, 0, 0]);
for (const y of (rails ? [24] : [25, 30])) guide(rotor, [60, y, 0], [150, y, 0]);
if (!rails)
  for (const y of [20, 34, -20, -34]) {
    guide(rotor, [32, y, 17], [32, y, 61]);
    guide(rotor, [32, y, 8], [32, y + Math.sign(y) * 45, -64]);
  }
guide(scene, [-113, -19, 0], [-113, -61, 0], true);
if (!rails) guide(scene, [123, -10, 0], [123, -65, 0]);
async function build() {
  const loader = new STLLoader();
  const [bridge, hook, pad, bearingTest, hornTest] = STL_DATA.map((encoded) =>
    loader.parse(
      Uint8Array.from(atob(encoded), (ch) => ch.charCodeAt(0)).buffer,
    ),
  );
  group(0, false, 0, -64);
  wood(rails ? 6.65 : 0, rails ? -254.9 : -243.9, 0, 415, 18, 278);
  if (rails) {
    // Measured frame, nominal 18 mm horn overhang. The bearing alone slides.
    group(0, false, -108, -60);
    wood(-139.4, -137.95, 0, 88.9, 215.9, 88.9);
    group(12, false, -108, -30);
    box(-139.4, -24.5, 0, 88.9, 11, 88.9, 0xe99c3c, 0.65);
    group(0, false, 128, -60);
    wood(152.7, -137.95, 0, 88.9, 215.9, 88.9);
  } else {
    group(0, false, -108, -40, 0, true);
    wood(-147.32, -126.95, 0, 88.9, 215.9, 88.9);
    group(0, false, 108, -40);
    wood(147.32, -126.95, 0, 88.9, 215.9, 88.9);
  }
  group(1, false, -108, 0, 0, true);
  ring(-112.87, 0, 0, 18.9, 11, 16, metal);
  box(-112.87, -16, 0, 16, 6, 71, metal, 1);
  for (let s of [-1, 1]) {
    pin(-112.87, -13.2, s * 28, 5.6, 1, steel, "y");
    pin(-112.87, -10.9, s * 28, 4.6, 4, ink, "y", 6);
  }
  group(1, true, -108, 0, 0, true);
  ring(-112.87, 0, 0, 11, 6, 16, steel);
  if (rails) {
    group(2, true, -144);
    ring(-122.67, 0, 0, 8, 1.6, 1.2, orange);
    group(2, true, -179);
    pin(-117.27, 0, 0, 1.5, 12, steel);
    pin(-124.77, 0, 0, 2.75, 3, metal);
    pin(-126.29, 0, 0, 1.45, 0.1, ink, "x", 6);
  } else {
    group(2, true, -67);
    shaft = pin(0, 0, 0, 6, 1, metal);
    group(2, true, -154, 0, 0, true);
    ring(-128, 0, 0, 15, 6, 10, metal);
    box(-128, 0, 0, 10.1, 0.6, 29, steel);
    for (let s of [-1, 1]) pin(-128, 3, 10 * s, 2.4, 7, ink, "y", 6);
  }
  if (rails) {
    group(3, true, -36);
    printed(bridge, cyan, -122.07, -135, -10, 0, 0);
    group(5, true, 36);
    printed(hook, orange, 64.75, -135, -10, 0, 0);
    for (const sign of [-1, 1])
      for (const face of [-1, 1]) {
        group(11, true, 36 * sign, 0, face * 16);
        box(sign * 79.75, 0, face * 3.9, 4, 240, 0.5, 0xaccae2);
      }
    for (const sign of [-1, 1])
      for (const y of [-128.5, 128.5]) {
        const x = sign * 77;
        group(9, true, 36 * sign, 0, 39).userData.gate = y > 0 ? 1 : 0;
        pin(x, y, 19.3, 1.5, 25, metal, "z");
        pin(x, y, 33.3, 2.8, 3, ink, "z", 6);
        group(9, true, 36 * sign, 0, -32).userData.gate = y > 0 ? -1 : 0;
        pin(x, y, 13, 3.2, 4, metal, "z", 6);
        group(9, true, 36 * sign, Math.sign(y) * 30, 0).userData.sleeve = y > 0;
        pin(x, y, 24.15, 3, 8.15, 0x455c70, "z");
      }
  } else {
    group(3, true);
    printed(bridge, cyan, -88.25, 42, -15, Math.PI / 2, 0);
  }
  if (!rails) {
    group(3, true, 0, 0, -36);
    pin(-75.25, -2, -10.6, 1.5, 30, metal, "y");
    pin(-75.25, 12.5, -10.6, 2.8, 3, ink, "y");
    pin(-75.25, -12.4, -10.6, 3, 2.8, metal, "y", 6);
  }
  group(4, true, 0, 0, 158);
  box(0, 0, 24.15, 164.3, 249.3, 7.1, 0x687c90, 3.4);
  box(0, 0, 24.15, 164, 249, 7.2, 0x111924, 3);
  decal(0, 0, 27.8, 141.5, 226.4, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#10273c");
    bg.addColorStop(1, "#125868");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#8ee7d7";
    ctx.font = "bold 30px system-ui";
    ctx.fillText("M A D F A C T", 52, 99);
    ctx.fillStyle = "white";
    ctx.font = "bold 60px system-ui";
    ctx.fillText("Portrait", 52, 191);
    for (let j = 0; j < 5; j++)
      for (let k = 0; k < 5; k++) {
        ctx.fillStyle = ["#1c6b7b", "#77dfc8", "#499da8", "#ffba60", "#e6f2ed"][
          (j * j + k * 3 + j * k) % 5
        ];
        ctx.fillRect(54 + k * 110, 286 + j * 110, 92, 92);
      }
    ctx.fillStyle = "#d1f4fa";
    ctx.font = "32px system-ui";
    ctx.fillText("Galaxy Tab S4", 52, h - 75);
  });
  pin(0, 118, 27.8, 2.2, 0.5, steel, "z");
  pin(0, 110, 20, 5.7, 1.4, ink, "z");
  if (!rails)
    for (let s of [-1, 1]) {
      group(5, true, 0, 45 * s, -45);
      const h = printed(hook, orange, 46, 11, 8, 0, -Math.PI / 2);
      if (s < 0) {
        h.rotation.order = "ZYX";
        h.rotation.z = Math.PI;
        h.position.set(18, -11, 8);
      }
      for (let y of [20, 34]) {
        group(5, true, 0, 0, 42);
        pin(32, s * y, 8, 1.5, 16, metal, "z");
        pin(32, s * y, 17.5, 2.8, 3, ink, "z");
        group(5, true, 0, s * 45, -72);
        pin(32, s * y, 6.6, 3.1, 2.8, metal, "z", 6);
      }
    }
  group(6, false, rails ? 34 : 108, rails ? 0 : -23);
  if (rails) {
    for (const z of [-5, 5]) {
      pin(115.5, -34.75, z, 1.45, 15, steel);
      pin(107.25, -34.75, z, 2.6, 2.5, metal, "x", 6);
    }
  } else {
    printed(pad, cyan, 102.87, -19, -37, 0, 0).rotation.set(0, 0, 0);
    // Orient the pad length along the wood depth.
    const shim = part.children[0];
    shim.geometry = pad
      .clone()
      .applyMatrix4(
        new T.Matrix4().makeBasis(v(0, 0, 1), v(1, 0, 0), v(0, 1, 0)),
      );
  }
  group(7, false, rails ? 72 : 108, rails ? 45 : 0);
  if (rails) part.rotation.x = -Math.PI / 2;
  box(122.87, 0, -10, 40, 19.9, 40, ink, 1.5);
  box(123, 0, -10, 27, 20, 40.1, red, 1);
  for (let s of [-1, 1]) {
    box(110, 0, -10 + s * (rails ? 23.625 : 23.5), 3, 20, rails ? 7.25 : 7, ink, 1);
    for (let y of [-5, 5]) pin(108.4, y, -10 + s * (rails ? 24.75 : 24), 1.7, 0.5, steel);
  }
  if (rails) {
    // Local Z points up after the case is turned upright.
    pin(138, 0, 15, 1.6, 11, ink, "z");
    pin(138, 24, 20, 1.6, 49, ink, "y");
  }
  pin(rails ? 102 : 101, 0, 0, 7, rails ? 2 : 4, ink);
  pin(rails ? 100.375 : 97, 0, 0, 3, rails ? 1.25 : 5, metal);
  decal(123, 0, 10.12, 25, 16, (ctx, w, h) => {
    ctx.fillStyle = "#ae1e32";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "white";
    ctx.font = "bold 162px system-ui";
    ctx.fillText("25 kg", 60, 195);
    ctx.font = "bold 82px system-ui";
    ctx.fillText("DS3225MG", 52, 320);
  });
  group(8, true, 58, 0);
  if (rails) {
    // Reference horn, matching the negative pocket in rails.py.
    printed(pad, metal, 90.25, -8, -8, 0, 0);
    for (const [y, length] of [[0, 14], [24, 8]]) {
      group(8, true, -20);
      pin(86.25 + length / 2, y, 0, 1.48, length, steel);
      pin(84.75, y, 0, 2.75, 3, ink);
      pin(83.21, y, 0, 1.4, 0.1, steel, "x", 6);
    }
  } else {
    ring(93, 0, 0, 8, 2, 9.5, metal);
    box(90.25, 15, 0, 4, 32, 8, metal, 2);
    pin(90.25, 30, 0, 4, 4, metal);
    pin(88, 0, 0, 3.8, 3, ink);
    for (let y of [25, 30]) {
      group(8, true, -20, 0, 0);
      pin(87.75, y, 0, 1.48, 10, steel);
      pin(81.25, y, 0, 2.35, 3, ink, "x", 6);
    }
  }
  if (rails) {
    group(14, false);
    printed(bearingTest, cyan, -19.66, -11, -31, 0, 0);
    printed(hornTest, orange, 5, -23.5, 29, 0, Math.PI);
    group(13, false).visible = active === 7;
    pin(87, 0, 0, 4.2, 1, orange);
    pin(88, 0, 0, 1.7, 1, ink);
    box(87, 0, 0, 1, 0.48, 250, orange);
  }
  $("loading").hidden = true;
  update();
}
const tr = (e, f) => (fa ? f : e);
const originalData = () => [
  [
    tr("Posts & base", "پایه و کف"),
    tr(
      "Two 88.9 mm square posts, 215.9 mm high. Center both axes front to back. Base dimensions are illustrative.",
      "دو پایه با مقطع ۸۸٫۹ و ارتفاع ۲۱۵٫۹ میلی‌متر. محورهای دو طرف را هم‌راستا کن. ابعاد کف تقریبی است.",
    ),
  ],
  [
    tr("KP001 bearing", "یاتاقان"),
    tr(
      "Bolt the feet to the left post. Only the inner ring turns. The shaft center sits 19 mm above the wood in this model.",
      "پایه‌های یاتاقان را روی چوب چپ ببند. فقط حلقه داخلی می‌چرخد. مرکز شفت در مدل ۱۹ میلی‌متر بالای چوب است.",
    ),
    "bearings",
  ],
  [
    tr("Stub & collar", "شفت و بست"),
    tr(
      "Cut a stub from the Ø12 × 350 mm shaft after dry fitting. Slide it through the inner ring into the bridge. Tighten the split collar outside the bearing, clear of the housing.",
      "پس از جا زدن آزمایشی، شفت ۱۲ میلی‌متری را کوتاه کن. از حلقه داخلی به داخل پل ببر و بست را بیرون یاتاقان با فاصله از بدنه ببند.",
    ),
    "collars",
  ],
  [
    tr("01 · Bridge", "۰۱ · پل"),
    tr(
      "The printed socket grips the stub with an M3 × 30 pinch bolt. The slotted opposite ear screws to the horn. Test gauges 04 and 03 first.",
      "سوکت چپ با پیچ ۳۰ میلی‌متری M3 دور شفت بسته می‌شود. شیار سمت راست به دسته وصل می‌شود. اول نمونه‌های ۰۴ و ۰۳ را تست کن.",
    ),
  ],
  [
    tr("Tab S4", "تبلت"),
    tr(
      "Slide the bare tablet down the padded side rails after installing the lower hook. Check the 8.3 mm channel with gauge 05. Screen artwork is illustrative.",
      "تبلت بدون قاب را بعد از نصب قلاب پایین از بالا وارد ریل‌های نرم کن. شیار ۸٫۳ میلی‌متری را با نمونه ۰۵ بررسی کن.",
    ),
  ],
  [
    tr("02 · Hooks ×2", "۰۲ · دو قلاب"),
    tr(
      "Insert four M3 × 16 screws from the tablet side before fitting the tablet. Recess the heads. Secure the lower hook first and the upper hook last, with nuts behind.",
      "قبل از تبلت، چهار پیچ M3 به طول ۱۶ از سمت تبلت بگذار. سر پیچ‌ها پایین‌تر از سطح باشند. اول قلاب پایین و در آخر بالا را با مهره از پشت ببند.",
    ),
  ],
  [
    tr("06 · Shim", "۰۶ · فاصله‌گذار"),
    tr(
      "Trial 9 mm riser. Align the servo screw with the bearing bore. The 74 × 40 mm shim places the motor for fitting only.",
      "فاصله‌گذار آزمایشی ۹ میلی‌متری برای تنظیم محور سروو با مرکز یاتاقان است. ابعاد آن ۷۴ در ۴۰ است.",
    ),
  ],
  [
    tr("DS3225MG", "سروو"),
    tr(
      "Keep the case fixed. Only the output turns. Use a rigid bracket before loading. The bracket, wiring and external supply are outside this model.",
      "بدنه ثابت و خروجی متحرک است. قبل از بارگذاری پایه محکم نصب کن. براکت، سیم‌ها و تغذیه در این مدل نیستند.",
    ),
  ],
  [
    tr("Horn & screws", "دسته و پیچ‌ها"),
    tr(
      "Center the unloaded servo. Point the horn up at level and seat its center screw. Two screws pass through the bridge slot into the arm. Hole radii 25 and 30 mm are estimates. Check with gauge 03.",
      "سرووی آزاد را وسط ببر. دسته را رو به بالا نصب کن و پیچ مرکز را ببند. دو پیچ از شیار وارد دسته می‌شوند. شعاع‌های ۲۵ و ۳۰ تقریبی‌اند. با نمونه ۰۳ بررسی کن.",
    ),
  ],
];
function data() {
  const d = originalData();
  if (!rails) return d;
  d[0][1] = tr(
    "Both posts stay fixed at equal height. Photo estimates in mm · 89 square × 216 high, inside gap ≈203. Leave both tops intact.",
    "هر دو ستون ثابت و هم‌قد هستند. مقطع حدود ۸۹ در ۸۹، ارتفاع ۲۱۶ و فاصله داخلی حدود ۲۰۳ میلی‌متر است. ستون‌ها را نبر."
  );
  d[1][1] = tr(
    "Slide the bearing away from the servo on the spacer. Align with the real rails and dummy before marking holes. Keep the whole foot supported.",
    "یاتاقان را روی لقمه از سروو دور کن. با ریل‌ها و ماکت تنظیم کن و بعد جای پیچ‌ها را علامت بزن. تمام کف یاتاقان روی لقمه باشد."
  );
  d[12] = [tr("11 mm spacer", "لقمه ۱۱ میلی‌متری"), tr(
    "Use your board under the bearing only. Trim to the post top (about 89 × 89 mm). The 11 mm spacer plus 19 mm bearing height brings the axis to 30 mm. Secure through to the post.",
    "از تخته یک قطعه حدود ۸۹ در ۸۹ میلی‌متر فقط برای زیر یاتاقان ببر. ارتفاع ۱۱ به اضافه ۱۹ محور را به ۳۰ میلی‌متر می‌رساند. آن را به ستون محکم کن."
  )];
  d[2] = [
    tr("Axle retainer", "مهار محور"),
    tr(
      "Tap the 2.5 mm pilot M3 × 0.5. Insert the axle through the bearing, then secure a 16 mm washer with an M3 × 12 screw. Keep the washer clear of the housing.",
      "سوراخ ۲٫۵ را با قلاویز M3 گام ۰٫۵ رزوه کن. محور را از یاتاقان عبور بده، سپس واشر ۱۶ و پیچ M3 به طول ۱۲ را ببند. واشر نباید به بدنه گیر کند.",
    ),
  ];
  d[3] = [
    tr("Left rail + axle", "ریل چپ و محور"),
    tr(
      "The 11.9 mm axle is printed with the rail. Its shoulder limits outward rail movement. Check free rotation and axial play with a dummy.",
      "محور ۱۱٫۹ همراه ریل چاپ می‌شود. پله روی محور حرکت ریل را محدود می‌کند. لقی و چرخش را با ماکت بررسی کن.",
    ),
  ];
  d[4] = [
    tr("Tab S4", "تبلت"),
    tr(
      "With the rails level, slide a screen-up dummy in from the far end. Check the bezel, camera and buttons.",
      "ریل‌ها را افقی نگه دار و ماکت را از انتهای دور با صفحه رو به بالا وارد کن. لبه نمایشگر، دوربین و دکمه‌ها را بررسی کن.",
    ),
  ];
  d[5] = [
    tr("Right rail", "ریل راست"),
    tr(
      "The 2.5 mm pocket locates the arm. Each recessed screw has 4 mm of plastic under its head. Check the heads sit below the tablet channel.",
      "عمق جای دسته ۲٫۵ و ضخامت زیر سر پیچ‌ها ۴ میلی‌متر است. سر پیچ‌ها نباید وارد شیار تبلت شوند.",
    ),
  ];
  d[6] = [
    tr("Ear screws", "پیچ‌های گوشواره"),
    tr(
      "Two screws through the lower ear into the inside face. A single ear can flex. Add a rear brace before loading. Verify the ear and cable clearances on the real part.",
      "دو پیچ گوشواره پایین را به سطح داخلی ستون وصل می‌کنند. پیش از بارگذاری بدنه را از پشت هم مهار کن.",
    ),
  ];
  d[7] = [
    tr("Upright servo", "سروو عمودی"),
    tr(
      "Seat the case on the right post with the lower ear flush against its inner edge. Shaft height ≈30 mm. Route the lead upward and brace the body.",
      "بدنه روی ستون راست و گوشواره پایین روی لبه داخلی قرار می‌گیرد. ارتفاع محور حدود ۳۰ میلی‌متر است. مسیر سیم را آزاد بگذار و بدنه را مهار کن.",
    ),
  ];
  d[8] = [
    tr("Servo horn", "دسته سروو"),
    tr(
      "At neutral, the horn points horizontally toward the camera end of the tablet. With power off, align it to the rail. Use the center and 24 mm holes. Check the pocket and threads first.",
      "در زاویه صفر دسته افقی و به سمت دوربین تبلت است. برق را قطع کن و دسته را با ریل هم‌راستا کن. از سوراخ مرکز و سوراخ ۲۴ میلی‌متری استفاده کن.",
    ),
  ];
  d[9] = [
    tr("End clamps ×4", "چهار بست انتهایی"),
    tr(
      "Four sleeved M3 × 25 screws and locknuts block sliding at both ends. Remove the far pair for insertion at level. Avoid squeezing the glass.",
      "چهار پیچ M3 به طول ۲۵ با روکش و مهره قفل‌دار نصب کن. برای ورود تبلت دو پیچ انتهای دور را بردار. روی شیشه فشار نده.",
    ),
  ];
  d[10] = [
    tr("Shoulder", "پله محور"),
    tr(
      "The bearing sits between the printed shoulder and the retaining washer. The nominal 18.4 mm space allows 1.2 mm per side around the modeled 16 mm bearing.",
      "یاتاقان بین پله محور و واشر قرار می‌گیرد. فاصله ۱۸٫۴ میلی‌متر است و در مدل از هر طرف ۱٫۲ میلی‌متر آزاد است.",
    ),
  ];
  d[11] = [
    tr("Soft pads ×4", "چهار نوار نرم"),
    tr(
      "Apply one 0.5 × 4 × 240 mm strip per channel face, including adhesive. The remaining 7.3 mm opening leaves 0.2 mm total nominal clearance.",
      "روی هر سطح شیار یک نوار ۰٫۵ در ۴ در ۲۴۰ میلی‌متر با احتساب چسب قرار بده. فاصله باقی‌مانده ۷٫۳ میلی‌متر است.",
    ),
  ];
  return d;
}
const poses = [
  [[0.57, 0.29, 1], [0, -60, 0], 530],
  [[-0.58, 0.28, -1], [0, -52, 0], 540],
  [[0, 0.06, 1], [0, -55, 0], 470],
  [[-0.48, 0.35, -1], [-102, -5, 0], 147],
  [[0.6, 0.45, -1], [108, 0, 0], 155],
  [[-0.83, 0.18, -1], [55, 0, 0], 155],
];
if (rails) {
  poses[0] = [[0.68, 0.86, 1], [5, -105, 0], 560];
  poses[1] = [[-0.58, 0.65, -1], [0, -105, 0], 560];
  poses[2] = [[0, 0.16, 1], [0, -62, 0], 445];
  poses[5] = [[-0.8, 0.67, 0.25], [111, 11, -10], 84];
}
if (rails) poses.push([[0.7, 0.55, 1], [77, 0, -121], 83]);
if (rails) poses.push([[1, 0, 0], [0, 0, 0], 310]);
if (rails) poses[4] = [[-0.48, 0.23, -1], [125, -18, 0], 108];
if (rails) poses.push([[-0.65, 0.35, 1], [-118, 0, 0], 82]);
if (rails) poses.push([[-1, 0.32, 0.66], [0, 0, 0], 87]);
function fit() {
  const ratio = canvas.clientWidth / Math.max(1, canvas.clientHeight),
    e = +$("explode").value / 100;
  span = rails && active === 5 ? 84 + 166 * e :
    poses[active][2] + (active < 3 ? lift : 0) + (active >= 3 ? 245 : 255) * e;
  const half = (span / 2) * Math.max(1, (active < 3 ? 1 : 1.25) / ratio);
  Object.assign(camera, {
    top: half,
    bottom: -half,
    right: half * ratio,
    left: -half * ratio,
  });
  camera.updateProjectionMatrix();
  redraw();
}
function showAxis(i) {
  for (const p of groups)
    p.visible =
      i === 9 ? p.userData.id === 14 : p.userData.id === 14 ? false :
      i === 7 ? [4, 13].includes(p.userData.id) : i === 5 ? [5, 7, 8].includes(p.userData.id) : i === 4 ? [0, 6, 7].includes(p.userData.id) || (p.userData.id === 8 && p.userData.delta.x > 0) : p.userData.id !== 13;
  for (const m of items)
    if (m.parent.userData.id === 4)
      m.material.emissive.set(i === 7 ? 0x368486 : 0);
}
function pose(i) {
  if (rails) {
    showAxis(i);
    $("testInfo").hidden = i !== 9;
    if (i === 9) {
      $("tilt").value = $("explode").value = $("lift").value = 0;
      $("testInfo").textContent = tr(
        "Teal · 11.9 mm pin for the 12 mm bore. Orange · horn pocket and screw holes. Print both at 100% before the long rails.",
        "فیروزه‌ای · محور ۱۱٫۹ برای سوراخ ۱۲ میلی‌متری. نارنجی · جای دسته و پیچ‌ها. قبل از ریل‌ها هر دو را با مقیاس ۱۰۰٪ چاپ کن."
      );
    }
    if (i === 6) $("tilt").value = 0;
    if (i === 5 && active !== 5) {
      $("tilt").value = 0;
      $("explode").value = 50;
      update();
    }
    if (active === 5 && i !== 5) { $("explode").value = 0; update(); }
    if (i === 7) {
      $("explode").value = $("lift").value = 0;
      update();
    }
  }
  active = i;
  if (rails) update();
  const [d, t] = poses[i];
  orbit.target.set(...t);
  if (i < 3) orbit.target.z -= lift / 2;
  camera.position.copy(orbit.target).addScaledVector(v(...d).normalize(), 900);
  camera.zoom = 1;
  fit();
  orbit.update();
  Array.from($("views").children).forEach((b, k) =>
    b.setAttribute("aria-pressed", k === i),
  );
}
function focus(id, change = true) {
  selected = id;
  const item = data()[id];
  $("detail").innerHTML = item
    ? (item[2] ? '<img alt="" src="../photos/' + item[2] + '.png">' : "") +
      "<h2>" +
      item[0] +
      "</h2><p>" +
      item[1] +
      "</p>"
    : "";
  Array.from($("parts").children).forEach((b, i) =>
    b.setAttribute("aria-pressed", i === id),
  );
  for (const m of items) {
    const d = m.parent.userData.id,
      fade = id >= 0 && (id === 10 ? d !== 3 : id !== d);
    m.material.transparent = fade;
    m.material.opacity = fade ? 0.16 : 1;
    m.material.depthWrite = !fade;
    m.material.emissive.set(id === d ? 0x242117 : 0);
  }
  if (change && id >= 0) pose([0, 3, 8, 1, 0, 1, 4, 4, 5, 6, 3, 6, 3][id]);
}
function update() {
  const a = +$("tilt").value,
    e = +$("explode").value / 100,
    g = +$("gap").value,
    dx = (rails ? 195.12 : 193.12) - g;
  if (rails) {
    showAxis(active);
    if (Math.abs(dx) >= 1.19999 && [0,1,2,3,8].includes(active)) {
      for (const p of groups)
        p.visible = [0,1,6,7,12].includes(p.userData.id) ||
          (p.userData.id === 8 && p.userData.delta.x > 0);
    }
    const value = +$("lift").value;
    const previous = lift;
    unlock = Math.min(1, value / 20);
    lift = Math.max(0, value - 20) * 3.375;
    if (active < 3) {
      orbit.target.z -= (lift - previous) / 2;
      camera.position.z -= (lift - previous) / 2;
    }
    $("phase").textContent =
      value === 0
        ? tr("Clamped", "بسته")
        : value <= 20
          ? tr("Release far pair", "باز کردن انتهای دور")
          : tr("Slide ", "خروج ") + Math.round(lift) + " mm";
  }
  // Local +Z is the screen normal. At balance it points up (+Y).
  rotor.rotation.x = ((a - (rails ? 90 : 0)) * Math.PI) / 180;
  for (const { l, move } of guides) {
    l.visible = e > 0.03;
    const p = l.geometry.getAttribute("position");
    const start = v().fromBufferAttribute(p, 0);
    l.scale.setScalar(e);
    l.position.copy(start).multiplyScalar(1 - e);
    if (move) l.position.x += dx;
  }
  groups.forEach((p) => {
    p.position.copy(p.userData.delta).multiplyScalar(e);
    if (rails && active === 5) {
      if (p.userData.id === 8 && p.userData.delta.x > 0) p.position.x = 94 * e;
      if (p.userData.id === 7) p.position.x = 146 * e;
    }
    if (p.userData.slide) p.position.x += dx;
    if (rails) {
      if ([6, 7].includes(p.userData.id)) p.position.x -= 3.25;
      if (p.userData.id === 4) p.position.y += lift;
      if ([4, 9].includes(p.userData.id)) p.position.z -= 24.15;
      if (p.userData.gate) p.position.z += unlock * p.userData.gate * 35;
      if (p.userData.sleeve) p.position.y += Math.max(0, unlock * 2 - 1) * 32;
      if (p.userData.sleeve)
        p.position.x +=
          Math.sign(p.userData.delta.x) * Math.max(0, unlock * 4 - 3) * 20;
    }
  });
  if (shaft) {
    shaft.scale.y = (rails ? 51.25 : 77) - dx;
    shaft.position.x = (rails ? -111.375 : -98.5) + dx / 2;
  }
  $("at").textContent = rails && a === 0 ? tr("0° · Level", "۰° · افقی") : a + "°";
  $("ae").textContent = Math.round(e * 100) + "%";
  $("ag").textContent = g.toFixed(2) + " mm";
  const fmt = (n) => n.toFixed(1);
  if (rails) {
    const ok = Math.abs(g - 195.12) < 1.19999;
    $("readout").textContent = ok
      ? tr(
          "Bearing clearance   •   Shoulder " +
            (g - 193.92).toFixed(2) +
            " mm   /   Washer " +
            (196.32 - g).toFixed(2) +
            " mm. Verify against your bearing.",
          "فاصله تا پله " +
            (g - 193.92).toFixed(2) +
            " و تا واشر " +
            (196.32 - g).toFixed(2) +
            " میلی‌متر. با یاتاقان خودت بررسی کن.",
        )
      : tr(
          "Frame only. Move the bearing " + Math.abs(dx).toFixed(1) + (dx > 0 ? " mm away from" : " mm toward") + " the servo. Select Center bearing to restore the rails.",
          "فقط قاب. یاتاقان را " + Math.abs(dx).toFixed(1) + (dx > 0 ? " میلی‌متر از سروو دور کن." : " میلی‌متر به سروو نزدیک کن.") + " برای نمایش ریل‌ها مرکز یاتاقان را بزن.",
        );
    $("readout").style.color = ok ? "" : "#ffbb79";
  } else
    $("readout").textContent = tr(
      (rails
        ? "Rails 176.5 mm · Bearing-side clearance "
        : "Bridge 176.5 mm · Bearing-side clearance ") +
        fmt(g - 176.5) +
        " mm. Moving the left post gives a wood gap of " +
        fmt((rails ? 214.37 : 205.74) - dx) +
        " mm and an illustrative " +
        fmt(77 - dx) +
        " mm stub.",
      (rails ? "عرض ریل‌ها ۱۷۶٫۵ و فضای آزاد " : "عرض پل ۱۷۶٫۵ و فضای آزاد ") +
        fmt(g - 176.5) +
        " میلی‌متر. با تغییر جای پایه چپ، فاصله چوب‌ها " +
        fmt((rails ? 214.37 : 205.74) - dx) +
        " و طول شفت نمونه " +
        fmt(77 - dx) +
        " میلی‌متر می‌شود.",
    );
  fit();
}
function buttons(el, names, cb) {
  $(el).replaceChildren(
    ...names.map((name, i) => {
      const b = document.createElement("button");
      b.textContent = name;
      b.onclick = () => cb(i);
      return b;
    }),
  );
}
function language() {
  document.documentElement.lang = fa ? "fa" : "en";
  document.documentElement.dir = fa ? "rtl" : "ltr";
  const labels = {
    lang: ["فارسی", "English"],
    side: ["Side hinge", "لولای کناری"],
    rod: ["Pushrod", "میله اتصال"],
    geo: ["R2 geometry", "هندسه R2"],
    lt: ["Tilt", "زاویه"],
    le: ["Explode", "جداسازی"],
    reset: ["Reset", "بازنشانی"],
    sub: ["DIRECT DRIVE / V1", "اتصال مستقیم"],
    title: ["Portrait assembly", "مونتاژ عمودی"],
    intro: [
      "Choose a part to see how it attaches. Drag to orbit, pinch or scroll to zoom.",
      "برای دیدن اتصال، قطعه را انتخاب کن. با کشیدن بچرخان و با دو انگشت بزرگ‌نمایی کن.",
    ],
    fit: ["Frame fit · estimates", "بررسی ابعاد تقریبی"],
    lg: ["Bearing to horn", "یاتاقان تا دسته"],
    measured: ["Your 7.1 in", "اندازه ۷٫۱ اینچ"],
    nominal: ["8.1 in posts", "فاصله ۸٫۱ اینچ"],
    warning: [
      "These two rough measurements give different layouts. Measure along the axle before cutting. Test with a dummy. The axis is 24 mm behind the tablet center. Disconnect the bridge before a full servo sweep.",
      "این دو اندازه تقریبی با هم تفاوت دارند. قبل از برش در امتداد محور اندازه بگیر. با ماکت آزمایش کن. محور از مرکز تبلت می‌گذرد. قبل از برش جای سروو را بررسی کن. برای تست کامل دسته را از پل جدا کن.",
    ],
    zip: ["Download print kit", "دانلود فایل‌های چاپ"],
    pdf: ["Fit sheet (EN)", "نقشه انگلیسی"],
  };
  if (rails) {
    labels.measured = ["Photo ≈180 mm", "عکس ≈۱۸۰ میلی‌متر"];
    labels.nominal = ["Center bearing", "مرکز یاتاقان"];
    labels.bearingFile = ["Bearing fit test STL", "آزمون محور یاتاقان"];
    labels.checkFile = ["Horn fit test STL", "آزمون جای دسته"];
    labels.leftFile = ["Left STL", "ریل چپ"];
    labels.rightFile = ["Right STL", "ریل راست"];
  }
  labels.other = rails ? ["Bridge V1", "پل قبلی"] : ["Two rails Rev 10", "دو ریل"];
  if (rails)
    Object.assign(labels, {
      motion: ["Remove tablet", "خروج تبلت"],
      sub: ["DIRECT DRIVE / REV 10", "اتصال مستقیم / ۱۰"],
      title: ["Balance platform", "صفحه تعادل"],
      intro: [
        "0° is level, screen up. Tilt ±60° around the center. Reset returns to level. Both posts stay fixed with the 11 mm spacer under the bearing.",
        "در صفر درجه تبلت افقی و صفحه رو به بالاست. چرخش تا ۶۰ درجه در هر جهت است. بازنشانی به حالت افقی برمی‌گردد. لقمه ۱۱ میلی‌متری زیر یاتاقان است.",
      ],
      warning: [
        "Fit model only. Separate rails transmit twist through the tablet. Use a dummy and keep power off until verified. The axis crosses the tablet center. Keep both posts intact. Check the bearing position before drilling.",
        "مدل آزمایشی است. گشتاور از تبلت عبور می‌کند. اول با ماکت بدون برق بررسی کن. محور از مرکز تبلت می‌گذرد. قبل از برش جای سروو را بررسی کن.",
      ],
      pdf: ["Fit notes", "راهنمای انگلیسی"],
    });
  for (const [k, pair] of Object.entries(labels))
    $(k).textContent = tr(...pair);
  buttons(
    "views",
    tr(
      [
        "Overview",
        "Rear",
        "Front",
        "Bearing",
        "Motor",
        "Horn",
        ...(rails ? ["Clamp", "Axis", "Retainer", "Fit tests"] : []),
      ],
      [
        "کلی",
        "پشت",
        "جلو",
        "یاتاقان",
        "سروو",
        "دسته",
        ...(rails ? ["بست", "محور", "واشر", "آزمون‌ها"] : []),
      ],
    ),
    (i) => {
      focus(-1);
      pose(i);
    },
  );
  buttons(
    "parts",
    data().map((d) => d[0]),
    (i) => focus(i === selected ? -1 : i),
  );
  focus(selected, false);
  update();
  pose(active);
}
$("lang").onclick = () => {
  fa = !fa;
  language();
};
$("reset").onclick = () => {
  $("tilt").value = $("explode").value = 0;
  if (rails) $("lift").value = 0;
  $("gap").value = rails ? 195.12 : 193.12;
  focus(-1);
  update();
  pose(0);
};
$("measured").onclick = () => {
  $("gap").value = 180.34;
  if (rails) { focus(-1); pose(3); }
  update();
};
$("nominal").onclick = () => {
  $("gap").value = rails ? 195.12 : 193.12;
  update();
};
for (const k of ["tilt", "explode", "gap"]) $(k).oninput = update;
if (rails) $("gap").oninput = () => {
  if (active !== 3) { focus(-1); pose(3); }
  update();
};
if (rails) {
  $("lift").oninput = () => {
    $("explode").value = $("tilt").value = 0;
    focus(-1);
    if (active !== 0) pose(0);
    update();
  };
  for (const name of ["tilt", "explode"])
    $(name).oninput = () => {
      $("lift").value = 0;
      if ((active === 6 && name === "tilt") || active === 9 || (active === 7 && name === "explode")) pose(0);
      update();
    };
}
let down;
canvas.onpointerdown = (e) => {
  down = [e.clientX, e.clientY];
};
canvas.onclick = (e) => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) return;
  const r = canvas.getBoundingClientRect(),
    ray = new T.Raycaster();
  ray.setFromCamera(
    new T.Vector2(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      1 - ((e.clientY - r.top) / r.height) * 2,
    ),
    camera,
  );
  if (active === 7 || active === 9) return;
  const hit = ray.intersectObjects(
    items.filter((m) => m.parent.visible),
    false,
  )[0];
  let id = hit?.object.parent.userData.id ?? -1;
  focus(id === selected ? -1 : id);
};
new ResizeObserver(() => {
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  fit();
}).observe(canvas);
language();
build().catch((e) => {
  $("loading").textContent = "Could not load the STL files. Reload to retry.";
  console.error(e);
});

function redraw() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => {
    pending = false;
    renderer.render(scene, camera);
  });
}
orbit.addEventListener("change", redraw);
document.addEventListener("click", redraw);
document.addEventListener("input", redraw);
redraw();
