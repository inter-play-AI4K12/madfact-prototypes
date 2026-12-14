import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
const canvas = document.querySelector("canvas"),
  slider = document.querySelector("input");
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 5000);
const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const controls = new OrbitControls(camera, canvas);
controls.minZoom = 0.5;
controls.maxZoom = 6;
scene.add(new T.HemisphereLight(0xf6fbff, 0xb8c6db, 1.8));
const sun = new T.DirectionalLight(0xfff3da, 2.3);
sun.position.set(300, 550, 380);
scene.add(sun);
const parts = [
  [
    "Steel axle",
    1,
    "Vigorous · 12 × 350 mm",
    "Slide the shaft through both tray clamps and both bearing blocks. Center it before tightening.",
  ],
  [
    "Pillow blocks",
    2,
    "ReliaBot · KP001",
    "Bolt one bearing to each upright. Align both bores before tightening the feet. Only the inner rings turn with the shaft.",
  ],
  [
    "Split collars",
    2,
    "HARFINGTON · 12 mm bore",
    "Clamp one outside each bearing. Leave clearance from the stationary housing.",
  ],
  [
    "Tray clamps",
    2,
    "MECCANIXITY · SHF12",
    "Each flange bolts to a vertical tab beneath the tray. The shaft passes through the tab and clamp. Tighten the split clamp onto the axle.",
  ],
  [
    "L-bracket",
    1,
    "FANDAMEI · 40 × 40 mm",
    "Fasten the top leg to the tray. The lower hole carries the ball joint. Align its bolt parallel to the axle.",
  ],
  [
    "Ball ends",
    2,
    "QUE-T · M4",
    "Thread one onto each end of the rod. Bolt one ball to the tray bracket and the other to the horn. Measure the ball bores for fasteners.",
  ],
  [
    "Threaded rod",
    1,
    "uxcell · M4 × 150 mm stock",
    "The model assumes 150 mm between ball centers. Measure the assembled ends and thread engagement before cutting the stock.",
  ],
  [
    "Servo & horn",
    1,
    "DS3225MG · fixed mount",
    "The housing stays on the base. The modeled horn radius is 40 mm. Measure your horn and check travel unloaded.",
  ],
  [
    "Tray & tabs",
    1,
    "Proposed fabrication",
    "The 360 × 250 mm tray has two vertical tabs with shaft clearance slots. The bare Galaxy Tab S4 (SM-T830) measures 249.3 × 164.3 × 7.1 mm and weighs 482 g. Allow for a case and add restraints before powered testing.",
  ],
  [
    "Base & uprights",
    1,
    "Proposed fabrication",
    "Bearing centers are 290 mm apart and 232 mm above the base surface. Measure the bearing feet before drilling.",
  ],
];
const steel = 0xb4c6d3,
  dark = 0x273341,
  black = 0x17212c,
  wood = 0xb78653,
  teal = 0x258f89,
  red = 0xc33d41,
  light = 0xd7e3eb;
const moving = new T.Group();
scene.add(moving);
const groups = parts.map((_, i) => {
  const g = new T.Group();
  g.userData.part = i;
  ([0, 2, 3, 4, 8].includes(i) ? moving : scene).add(g);
  return g;
});
function mesh(parent, geo, color, x, y, z) {
  const m = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      color,
      roughness: 0.57,
      metalness: color === steel ? 0.36 : 0.08,
    }),
  );
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function box(g, c, x, y, z, w, h, d) {
  return mesh(g, new T.BoxGeometry(w, h, d), c, x, y, z);
}
function disk(g, c, x, y, z, r, d, n = 36) {
  const m = mesh(g, new T.CylinderGeometry(r, r, d, n), c, x, y, z);
  m.rotation.x = Math.PI / 2;
  return m;
}
function ring(g, c, x, y, z, r, hole, d) {
  const s = new T.Shape();
  s.absarc(0, 0, r, 0, Math.PI * 2, false);
  const p = new T.Path();
  p.absarc(0, 0, hole, 0, Math.PI * 2, true);
  s.holes.push(p);
  return mesh(
    g,
    new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }),
    c,
    x,
    y,
    z - d / 2,
  );
}
const [
  shaft,
  bearings,
  collars,
  clamps,
  bracket,
  ends,
  rod,
  drive,
  tray,
  frame,
] = groups;
disk(shaft, steel, 0, 0, 0, 6, 350);
box(frame, wood, 0, 0, 0, 470, 16, 370);
const spread = [];
function pair(parent, sign, z, offset) {
  const g = new T.Group();
  parent.add(g);
  g.position.z = sign * z;
  spread.push((e) => (g.position.z = sign * (z + offset * e)));
  return g;
}
for (const sign of [-1, 1]) {
  const f = pair(frame, sign, 145, 0);
  box(f, wood, 0, 114.5, 0, 82, 213, 22);
  box(f, dark, 0, 14, 0, 104, 12, 38);
  const b = pair(bearings, sign, 145, 68);
  box(b, teal, 0, 224, 0, 71, 6, 16);
  ring(b, teal, 0, 240, 0, 18, 12, 16);
  ring(b, steel, 0, 240, 0, 12, 6, 19);
  for (const x of [-28, 28])
    mesh(b, new T.CylinderGeometry(5, 5, 4, 6), dark, x, 229, 0);
  const c = pair(collars, sign, 161, 110);
  ring(c, black, 0, 0, 0, 15, 6, 10);
  for (const x of [-11, 11]) disk(c, steel, x, 0, sign * 5.3, 1.8, 1, 6);
  const t = pair(tray, sign, 99, 0);
  // A U-shaped clearance slot lets the tray lift off the axle.
  box(t, wood, 0, 14, 0, 56, 12, 8);
  for (const x of [-18, 18]) box(t, wood, x, -4, 0, 20, 24, 8);
  const g = pair(clamps, sign, 109.5, 23);
  ring(g, steel, 0, 0, 0, 13, 6, 13);
  for (const x of [-17, 17]) {
    box(g, steel, x, 0, -sign * 3.5, 12, 15, 6);
    disk(g, dark, x, 0, sign * 1, 4, 4, 6);
  }
  box(g, dark, 0, 9.5, 0, 1, 7, 13.2);
}
box(tray, 0x507381, 0, 26, 0, 360, 12, 250);
// Samsung Galaxy Tab S4 (SM-T830), landscape without a case.
box(tray, black, 0, 35.55, 0, 249.3, 7.1, 164.3);
for (let i = -2; i <= 2; i++)
  for (let j = -2; j <= 2; j++)
    box(tray, 0x285363, 45 * i, 39.15, 28 * j, 43.5, 0.1, 26.5);
box(bracket, steel, 40, 19, 12, 18, 2, 40);
box(bracket, steel, 40, 0, 31, 18, 40, 2);
for (const y of [8, -14]) disk(bracket, dark, 40, y, 32, 2.5, 1);
box(drive, dark, 15, 24, 9, 68, 32, 36);
box(drive, black, 15, 62, 9, 41, 44, 20);
box(drive, red, 15, 66, 9, 42, 21, 21);
disk(drive, steel, 25, 84, 24, 6, 12);
const horn = new T.Group();
drive.add(horn);
horn.position.set(25, 84, 30);
box(horn, red, 20, 0, 0, 40, 8, 4);
disk(horn, red, 0, 0, 0, 9, 5);
disk(horn, light, 0, 0, 3, 4, 3, 6);
for (const x of [16, 24, 32, 40]) disk(horn, black, x, 0, 2, 1.6, 1);
const joints = [0, 1].map((i) => {
  const g = new T.Group();
  ends.add(g);
  ring(g, black, 0, 0, 0, 6, 3, 7);
  disk(g, steel, 0, 0, 0, 3.5, 10);
  disk(g, light, 0, 0, -3, 2, 20);
  disk(g, dark, 0, 0, 6, 3, 3, 6);
  box(g, black, 0, i ? -11 : 11, 0, 7, 15, 7);
  return g;
});
const bar = mesh(rod, new T.CylinderGeometry(2, 2, 119, 16), light, 0, 0, 0);
for (let y = -55; y <= 55; y += 3)
  mesh(bar, new T.CylinderGeometry(2.2, 2.2, 0.65, 12), steel, 0, y, 0);
let mode = 0,
  selected = -1;
const views = [
  [
    [470, 230, 640],
    145,
    590,
    "Assembled",
    "The servo turns the red arm. The pushrod lifts one side of the tray while the axle turns inside the two fixed bearings.",
  ],
  [
    [550, 270, 620],
    185,
    820,
    "Exploded view",
    "Parts are separated for inspection. From each axle end inward, fit a collar, bearing and tray clamp. The rod connects the two ball joints.",
  ],
  [
    [750, 230, 320],
    240,
    480,
    "Axle detail",
    "The tray is hidden. The clamps turn with the axle. The bearing housings stay fixed to the uprights.",
  ],
  [
    [100, 30, 800],
    164,
    350,
    "Linkage detail",
    "The frame and axle hardware are hidden. Follow the red horn through the two black ball ends to the steel L-bracket.",
  ],
];
function draw() {
  renderer.render(scene, camera);
}
function pose() {
  const angle = (-Number(slider.value) * Math.PI) / 180;
  const e = mode === 1 ? 1 : 0;
  moving.rotation.z = angle;
  moving.position.y = 240;
  spread.forEach((fn) => fn(e));
  tray.position.y = e * 105;
  bracket.position.y = e * 42;
  drive.position.x = -e * 65;
  // Intersect the horn and pushrod circles in the plane normal to the axle.
  const x = 40 * Math.cos(angle) + 14 * Math.sin(angle),
    y = 240 + 40 * Math.sin(angle) - 14 * Math.cos(angle);
  const dx = x - 25,
    dy = y - 84,
    d = Math.hypot(dx, dy);
  const along = (40 ** 2 - 150 ** 2 + d * d) / (2 * d);
  const h = Math.sqrt(40 ** 2 - along ** 2);
  const hx = 25 + (along * dx - h * dy) / d,
    hy = 84 + (along * dy + h * dx) / d;
  horn.rotation.z = Math.atan2(hy - 84, hx - 25);
  const rotation = Math.atan2(hx - x, y - hy);
  joints[0].position.set(hx, hy, 40 + e * 60);
  joints[1].position.set(x, y, 40 + e * 60);
  for (const joint of joints) joint.rotation.z = rotation;
  bar.position.set((hx + x) / 2, (hy + y) / 2, 40 + e * 104);
  bar.rotation.z = rotation;
  document.querySelector("output").textContent = slider.value + "°";
  draw();
}
function resize() {
  const { clientWidth: w, clientHeight: h } = canvas.parentElement;
  const span = views[mode][2],
    scale = Math.max(span / h, (span * 1.12) / w);
  camera.left = (-w * scale) / 2;
  camera.right = -camera.left;
  camera.top = (h * scale) / 2;
  camera.bottom = -camera.top;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  draw();
}
const list = document.querySelector("#parts"),
  detail = document.querySelector("#detail");
function highlight(index) {
  selected = index;
  groups.forEach((g, i) => {
    g.visible =
      mode === 2
        ? [0, 1, 2, 3].includes(i)
        : mode === 3
          ? [4, 5, 6, 7].includes(i)
          : true;
    g.traverse((m) => {
      if (!m.material) return;
      const faded = index !== -1 && index !== i;
      m.material.transparent = faded;
      m.material.opacity = faded ? 0.16 : 1;
      m.material.depthWrite = !faded;
      m.material.emissive.set(i === index ? 0x316859 : 0);
    });
    partButtons[i].setAttribute("aria-pressed", i === index);
  });
  const [title, note] =
    index < 0 ? views[mode].slice(3) : parts[index].slice(2);
  detail.innerHTML =
    "<strong>" +
    title +
    "</strong><p>" +
    note +
    "</p><p>Illustrative dimensions. Check fit and travel on the bench before cutting or drilling.</p>";
  draw();
}
function setView(i) {
  mode = i;
  document
    .querySelectorAll("nav button")
    .forEach((b, j) => b.setAttribute("aria-pressed", i === j));
  const [direction, height] = views[i];
  controls.target.set(0, height, 0);
  camera.position.set(...direction).add(controls.target);
  camera.zoom = 1;
  controls.update();
  resize();
  pose();
  highlight(-1);
}
const connections = [
  [
    "shaft",
    "12 × 350 mm",
    "Slide through the two tray clamps and both pillow blocks.",
  ],
  [
    "bearings",
    "KP001",
    "Bolt to the fixed uprights. The axle turns inside the bearings.",
  ],
  [
    "collars",
    "12 mm bore",
    "Clamp onto the axle just outside each pillow block.",
  ],
  [
    "clamps",
    "SHF12",
    "Bolt to the vertical tray tabs, then clamp around the axle.",
  ],
  [
    "bracket",
    "40 × 40 mm",
    "Fasten under the tray. Bolt the upper ball end to the hanging leg.",
  ],
  [
    "ends",
    "M4",
    "Thread onto the rod. Bolt one to the L-bracket and one to the servo horn.",
  ],
  [
    "rod",
    "M4 × 150 mm",
    "Join the two ball ends. Measure the assembled length before cutting.",
  ],
];
const dialog = document.querySelector("dialog");
const guide = document.querySelector("#guide");
const partButtons = parts.map(([label, count, product, note], i) => {
  const button = document.createElement("button");
  button.innerHTML = label + " × " + count;
  button.onclick = () => {
    if (!groups[i].visible) setView(0);
    highlight(selected === i ? -1 : i);
  };
  if (!connections[i]) {
    list.append(button);
    return button;
  }
  const [photo, size, connection] = connections[i];
  const row = guide.insertRow();
  const zoom = document.createElement("button");
  zoom.className = "photo";
  zoom.setAttribute("aria-label", "Enlarge " + label + " photo");
  const img = new Image();
  img.src = "./photos/" + photo + ".png";
  img.alt = product;
  zoom.append(img);
  zoom.onclick = () => {
    const preview = dialog.querySelector("img");
    preview.src = img.src;
    preview.alt = product;
    dialog.querySelector("strong").textContent = label + " · " + product;
    dialog.querySelector("p").textContent = note;
    dialog.showModal();
  };
  row.insertCell().append(zoom);
  button.className = "part";
  const spec = document.createElement("span");
  spec.textContent = size;
  button.append(spec);
  row.insertCell().append(button);
  row.insertCell().textContent = connection;
  row.onclick = (event) => {
    if (!event.target.closest("button")) button.click();
  };
  return button;
});
document
  .querySelectorAll("nav button")
  .forEach((b, i) => (b.onclick = () => setView(i)));
document.querySelector("#reset").onclick = () => {
  slider.value = 0;
  setView(0);
};
slider.oninput = pose;
controls.addEventListener("change", draw);
new ResizeObserver(resize).observe(canvas.parentElement);
setView(0);
