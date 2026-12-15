// 3D background: a particle cloud that changes shape as you scroll.
// If Three.js or WebGL is unavailable the page still works; only this layer is skipped.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';

const canvas = document.getElementById('scene');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width: 820px)').matches;

const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
camera.position.z = 14;

/* ---------- Particle shapes ---------- */
const COUNT = small ? 1400 : 3200;
const TAU = Math.PI * 2;

function shape(fn) {
  const out = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) out.set(fn(i, i / COUNT), i * 3);
  return out;
}
const rnd = (a = 1) => (Math.random() - 0.5) * 2 * a;

const shapes = {
  sphere: shape((i, t) => {
    const y = 1 - 2 * t, r = Math.sqrt(1 - y * y), a = i * 2.39996, R = 4.6 + rnd(0.15);
    return [Math.cos(a) * r * R, y * R, Math.sin(a) * r * R];
  }),
  cube: shape(i => {
    const p = [rnd(3.6), rnd(3.6), rnd(3.6)];
    p[i % 3] = i % 2 ? 3.6 : -3.6;
    return p;
  }),
  scatter: shape(() => [rnd(14), rnd(9), rnd(6) - 3]),
  helix: shape((i, t) => {
    const a = t * TAU * 4 + (i % 2) * Math.PI;
    const rung = i % 9 === 0 ? rnd(1) : 1;
    return [Math.cos(a) * 2.8 * rung + rnd(0.1), (t - 0.5) * 13, Math.sin(a) * 2.8 * rung + rnd(0.1)];
  }),
  torus: shape((i, t) => {
    const a = t * TAU * 2, r = 3 + Math.cos(1.5 * a) * 1.2;
    return [r * Math.cos(a) + rnd(0.45), r * Math.sin(a) + rnd(0.45), Math.sin(1.5 * a) * 1.8 + rnd(0.45)];
  }),
  wave: shape(i => {
    const side = Math.ceil(Math.sqrt(COUNT));
    const x = (i % side) / side - 0.5, z = Math.floor(i / side) / side - 0.5;
    return [x * 24, Math.sin(x * 14) * Math.cos(z * 12) - 3.5, z * 14];
  })
};

const positions = shapes.sphere.slice();
const colors = new Float32Array(COUNT * 3);
const palette = [new THREE.Color('#38e1ff'), new THREE.Color('#8b6cff'), new THREE.Color('#ff6ec7')];
for (let i = 0; i < COUNT; i++) {
  const c = palette[0].clone().lerp(palette[1 + (i % 7 === 0)], Math.random());
  c.toArray(colors, i * 3);
}

const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

// soft round dot
const dot = document.createElement('canvas');
dot.width = dot.height = 64;
const ctx = dot.getContext('2d');
const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
glow.addColorStop(0, '#fff');
glow.addColorStop(0.35, 'rgba(255,255,255,.7)');
glow.addColorStop(1, 'rgba(255,255,255,0)');
ctx.fillStyle = glow;
ctx.fillRect(0, 0, 64, 64);

const material = new THREE.PointsMaterial({
  size: 0.11, map: new THREE.CanvasTexture(dot), vertexColors: true,
  transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending
});
const cloud = new THREE.Points(geometry, material);
const group = new THREE.Group();
group.add(cloud);
scene.add(group);

/* ---------- Orbit rings and satellites (hero) ---------- */
const orbit = new THREE.Group();
const rings = [
  { radius: 5.4, color: '#38e1ff', tilt: [1.25, 0.25], speed: 0.45 },
  { radius: 6.2, color: '#8b6cff', tilt: [1.75, -0.5], speed: -0.3 },
  { radius: 7.0, color: '#ff6ec7', tilt: [1.45, 0.85], speed: 0.22 }
].map(({ radius, color, tilt, speed }) => {
  const ring = new THREE.Group();
  ring.rotation.set(tilt[0], tilt[1], 0);
  const line = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.012, 6, 160),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45 })
  );
  const satellite = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.34)),
    new THREE.LineBasicMaterial({ color, transparent: true })
  );
  ring.add(line, satellite);
  orbit.add(ring);
  return { line, satellite, radius, speed };
});
scene.add(orbit);

/* ---------- Scroll, pointer, resize ---------- */
const sections = [...document.querySelectorAll('section[data-shape]')];
const hero = document.querySelector('.hero-visual');
let target = shapes.sphere, name = 'sphere';
const pointer = { x: 0, y: 0 };
const anchor = new THREE.Vector3();
let dirty = true;

function readScroll() {
  let current = sections[0];
  for (const s of sections) if (s.getBoundingClientRect().top < innerHeight * 0.55) current = s;
  name = current.dataset.shape;
  target = shapes[name];
  dirty = true;
}

// World position on the z=0 plane behind a given screen point
function toWorld(px, py, out) {
  const h = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  return out.set((px / innerWidth - 0.5) * h * camera.aspect, (0.5 - py / innerHeight) * h, 0);
}

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  readScroll();
}

addEventListener('resize', resize);
addEventListener('scroll', readScroll, { passive: true });
addEventListener('pointermove', e => {
  pointer.x = e.clientX / innerWidth - 0.5;
  pointer.y = e.clientY / innerHeight - 0.5;
}, { passive: true });
resize();

/* ---------- Render loop ---------- */
const clock = new THREE.Clock();
let heroMix = 1;

function render() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = still ? 0 : clock.elapsedTime;
  const k = still ? 1 : 1 - Math.pow(0.04, dt);

  for (let i = 0; i < positions.length; i++) positions[i] += (target[i] - positions[i]) * k;
  geometry.attributes.position.needsUpdate = true;

  // In the hero the shape surrounds the portrait; elsewhere it centres behind the content
  const inHero = name === 'sphere';
  heroMix += ((inHero ? 1 : 0) - heroMix) * k;
  const r = hero.getBoundingClientRect();
  toWorld(r.left + r.width / 2, r.top + r.height / 2, anchor).multiplyScalar(heroMix);
  group.position.copy(anchor);
  orbit.position.copy(anchor);

  const fit = Math.min(1, Math.max(0.55, camera.aspect * 0.75));
  group.scale.setScalar(fit);
  orbit.scale.setScalar(fit);

  material.opacity += ((inHero ? 0.9 : 0.38) - material.opacity) * k;

  if (name === 'wave') group.rotation.set(0.15, Math.sin(t * 0.15) * 0.25, 0);
  else group.rotation.set(pointer.y * 0.25, t * 0.08 + pointer.x * 0.4, 0);

  orbit.rotation.set(pointer.y * 0.3, pointer.x * 0.35, 0);
  for (const { line, satellite, radius, speed } of rings) {
    const a = t * speed + radius;
    satellite.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
    satellite.rotation.set(t, t * 1.3, 0);
    line.material.opacity = 0.45 * heroMix;
    satellite.material.opacity = heroMix;
  }

  renderer.render(scene, camera);
}

if (still) {
  // No continuous animation: redraw only after scrolling or resizing
  const redraw = () => { if (dirty) { dirty = false; render(); } requestAnimationFrame(redraw); };
  redraw();
} else {
  renderer.setAnimationLoop(render);
}
