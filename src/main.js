// Mee's Restaurant
// A 3D restaurant room. Mee walks with the arrow keys (or W A S D) or by clicking
// the floor. Drag the mouse to turn the camera, scroll to zoom.
// Build mode (B) lets you buy, place, turn, move and sell furniture.

import * as THREE from 'three';
import { buildMee, buildCat, animateWalker, animateCat } from './characters.js';
import { ROOM, buildRoom, updateWalls } from './room.js';
import { sfx } from './audio.js';
import { createBuilder } from './build.js';
import { createButtons } from './buttons.js';
import { createService } from './service.js';
import { ITEMS } from './furniture.js';
import { createPlaces, SHOP } from './places.js';
import { createWardrobe } from './wardrobe.js';
import { spinExtras } from './characters.js';

// ---------- numbers to tune ----------
const MEE_SPEED = 3.2;       // metres per second
const TURN_SPEED = 10;       // how fast Mee turns to face where she walks
const EDGE = 0.45;           // how close Mee can get to a wall

// ---------- renderer, scene, lights ----------
const holder = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
holder.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#fde8f0');
scene.fog = new THREE.Fog('#fde8f0', 25, 60);

scene.add(new THREE.HemisphereLight('#ffffff', '#ffd0e0', 1.6));
const sun = new THREE.DirectionalLight('#fff6ea', 2.2);
sun.position.set(6, 12, 8);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 });
sun.shadow.bias = -0.0005;
scene.add(sun);
scene.add(sun.target);
// the sun (and its shadows) follows the middle of the room, which grows
let places = null;   // the Staff Room, Mee's House and the Golden Suite (places.js)
function placeSun() {
  let mx = ROOM.x0 + ROOM.width / 2, mz = ROOM.z0 + ROOM.depth / 2;
  const away = places && game.place !== 'restaurant' && places.places[game.place];
  if (away) { mx = away.origin.x + away.w / 2; mz = away.origin.z + away.d / 2; }
  sun.position.set(mx + 6, 12, mz + 8);
  sun.target.position.set(mx, 0, mz);
  const half = Math.max(ROOM.width, ROOM.depth) / 2 + 3;
  Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half });
  sun.shadow.camera.updateProjectionMatrix();
}

const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ---------- the restaurant ----------
const room = buildRoom(scene);

const mee = buildMee();
mee.position.set(0, 0, 1);
scene.add(mee);

const mochi = buildCat('mochi', { bowTie: true });
mochi.position.set(-3.5, 0, -3.6);
mochi.rotation.y = 0.5;
scene.add(mochi);
// Mochi's cushion
const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.12, 24), new THREE.MeshToonMaterial({ color: '#c9a7ff' }));
cushion.position.set(-3.5, 0.06, -3.6);
cushion.receiveShadow = true;
scene.add(cushion);
mochi.position.set(-3.5, 0, -2.6);   // Mochi starts next to her cushion

// ---------- game state ----------
const game = {
  coins: 0,
  paused: false,
  keys: {},
  target: null,       // where Mee is walking to after a click
  cam: { yaw: 0, pitch: 0.75, distance: 9 },
  building: false,
};

let buttons = null, service = null;
function showCoins() {
  document.getElementById('coin-count').textContent = game.coins;
  if (buttons) buttons.refresh();
}
const builder = createBuilder({ scene, camera, renderer, room, game, mee, onCoins: showCoins, onChange: furnitureChanged });
function furnitureChanged() {
  placeSun();
  if (buttons) buttons.refresh();
  if (service) service.refreshFurniture();
}
buttons = createButtons({ scene, game, mee, builder });
places = createPlaces({ scene, game, mee });
game.place = 'restaurant';
service = createService({ scene, game, mee, builder, onCoins: showCoins, places });
furnitureChanged();
// ---------- Remove button ----------
const removeButton = document.getElementById('remove-button');
const removeTip = document.getElementById('remove-tip');
function setRemoving(on) {
  if (on && game.building) builder.setBuilding(false);   // leave build mode
  game.removing = on;
  game.keys = {};
  removeButton.classList.toggle('on', on);
  removeTip.hidden = !on;
  document.body.classList.toggle('removing', on);
}
removeButton.addEventListener('click', () => { removeButton.blur(); setRemoving(!game.removing); });
removeTip.querySelector('button').addEventListener('click', () => setRemoving(false));
document.getElementById('build-button').addEventListener('click', () => { if (game.building && game.removing) setRemoving(false); });

// ---------- 🚪 Go: the Staff Room, Mee's House and the Golden Suite ----------
const goButton = document.getElementById('go-button');
const goPanel = document.getElementById('go-panel');
const SUITE_KEY = 'mees-restaurant-suite';
let suiteOwned = false;
try { suiteOwned = localStorage.getItem(SUITE_KEY) === '1'; } catch (e) { /* fresh */ }
function renderGo() {
  const list = goPanel.querySelector('.places');
  list.innerHTML = '';
  const all = [{ id: 'restaurant', icon: '🍽️', name: "Mee's Restaurant" }, ...Object.values(places.places)];
  for (const p of all) {
    // the Golden Suite is bought once with coins
    const locked = p.golden && !suiteOwned;
    const b = document.createElement('button');
    b.className = 'place' + (p.id === game.place ? ' here' : '') + (locked ? ' locked' : '') + (p.golden ? ' gold' : '');
    b.innerHTML = `<span class="icon">${p.icon}</span><span class="name">${p.name}<small>${
      p.id === game.place ? 'You are here' : locked ? `🔒 Buy it for 🪙 ${p.price}` : 'Go there'}</small></span>`;
    b.addEventListener('click', () => {
      if (locked) {
        if (game.coins < p.price) { sfx('nope'); b.querySelector('small').textContent = `Not enough coins yet: you need 🪙 ${p.price}`; return; }
        game.coins -= p.price;
        suiteOwned = true;
        try { localStorage.setItem(SUITE_KEY, '1'); } catch (e) { /* ignore */ }
        builder.save();
        showCoins();
        sfx('star');
      }
      goPanel.hidden = true;
      if (p.id !== 'restaurant') {
        if (game.building) builder.setBuilding(false);
        if (game.removing) setRemoving(false);
        if (game.sitting) standUp();
      }
      places.go(p.id);
    });
    list.appendChild(b);
  }
}
places.onGo = (id) => {
  placeSun();
  marker.visible = false;
  if (game.removing && !places.canDecorate()) setRemoving(false);
  document.body.classList.toggle('decorate', places.canDecorate());
  furniturePanel.hidden = true;
};

// ---------- 👗 Wardrobe (like Mee's Maze) ----------
// staff cats get names like "Waiter", "Waiter 2", "Waiter 3"
function staffCats() {
  const count = {};
  return service.staff.filter((s) => s.role !== 'mochi').map((s) => {
    const job = s.spec.name ? s.spec.name[0].toUpperCase() + s.spec.name.slice(1) : 'Staff';
    count[job] = (count[job] || 0) + 1;
    return { key: 'staff-' + s.role, name: job + (count[job] > 1 ? ' ' + count[job] : ''), model: s.model, coat: s.coat };
  });
}
const wardrobe = createWardrobe({
  game, mee, onCoins: showCoins,
  // every cat Mee can dress up: Mochi, the house cats and the staff cats
  cats: () => [
    { key: 'mochi', name: 'Mochi', model: mochi, coat: 'mochi' },
    ...places.places.house.pets.map((c, i) => ({ key: 'house-' + i, name: c.userData.petName, model: c, coat: c.userData.petName.toLowerCase() })),
    ...places.places.suite.pets.map((c, i) => ({ key: 'suite-' + i, name: c.userData.petName + ' (suite)', model: c, coat: c.userData.petName.toLowerCase() })),
    ...staffCats(),
  ],
});
places.hooks.wardrobe = () => wardrobe.open(true);
places.hooks.coins = showCoins;

// ---------- ➕ Add furniture in Mee's House and the Golden Suite ----------
const furniturePanel = document.getElementById('furniture-panel');
function renderFurniture() {
  const shelf = furniturePanel.querySelector('.shelf');
  const free = game.place === 'suite';
  furniturePanel.querySelector('.tip').textContent = free
    ? 'Everything is free and golden in the Golden Suite! Tap 🗑️ Remove, then a thing, to take it away.'
    : 'It appears in front of Mee. Tap 🗑️ Remove, then a thing, to take it away and get the coins back.';
  shelf.innerHTML = '';
  for (const item of SHOP) {
    const b = document.createElement('button');
    const poor = !free && game.coins < item.price;
    b.className = 'item' + (poor ? ' poor' : '');
    b.innerHTML = `<span class="icon">${item.icon}</span><span class="name">${item.name}</span><span class="price">${free ? 'Free' : '🪙 ' + item.price}</span>`;
    b.addEventListener('click', () => {
      const r = places.addFurniture(item.id);
      if (r !== 'ok') { sfx('nope'); furniturePanel.querySelector('.tip').textContent = r === 'full' ? 'There is no room left for that!' : 'Not enough coins yet.'; return; }
      furniturePanel.hidden = true;
      showCoins();
    });
    shelf.appendChild(b);
  }
}
document.getElementById('add-furniture-button').addEventListener('click', (e) => {
  e.currentTarget.blur();
  furniturePanel.hidden = !furniturePanel.hidden;
  game.keys = {};
  if (!furniturePanel.hidden) renderFurniture();
});
furniturePanel.querySelector('.close').addEventListener('click', () => { furniturePanel.hidden = true; });

// ---------- jumping (Space) ----------
const JUMP_TIME = 0.55, JUMP_HEIGHT = 0.7;
function jump() {
  if (game.jumpT != null || game.sitting || game.placeSeat) return;
  game.jumpT = 0;
  sfx('tick');
}
function updateJump(dt) {
  if (game.jumpT == null) return;
  game.jumpT += dt;
  const f = Math.min(1, game.jumpT / JUMP_TIME);
  mee.position.y = Math.sin(f * Math.PI) * JUMP_HEIGHT;
  mee.userData.legs.forEach((leg, i) => { leg.rotation.x = f < 1 ? (i ? -0.5 : -0.2) * Math.sin(f * Math.PI) : 0; });
  if (f >= 1) { game.jumpT = null; mee.position.y = 0; }
}
goButton.addEventListener('click', () => { goButton.blur(); goPanel.hidden = !goPanel.hidden; game.keys = {}; if (!goPanel.hidden) renderGo(); });
goPanel.querySelector('.close').addEventListener('click', () => { goPanel.hidden = true; });

window.restaurant = { game, mee, mochi, scene, camera, builder, buttons, service, places };

// keep the coins safe: save every few seconds, and when the page is closed or hidden
// (shutting the laptop lid hides the page)
setInterval(() => builder.save(true), 3000);
window.addEventListener('pagehide', () => builder.save(true));
document.addEventListener('visibilitychange', () => { if (document.hidden) builder.save(true); });

// ---------- camera ----------
const lookAt = new THREE.Vector3();
function updateCamera(dt, snap = false) {
  const c = game.cam;
  const want = new THREE.Vector3(mee.position.x, 0.9, mee.position.z);
  lookAt.lerp(want, snap ? 1 : Math.min(1, dt * 6));
  camera.position.set(
    lookAt.x + Math.sin(c.yaw) * Math.cos(c.pitch) * c.distance,
    lookAt.y + Math.sin(c.pitch) * c.distance,
    lookAt.z + Math.cos(c.yaw) * Math.cos(c.pitch) * c.distance,
  );
  camera.lookAt(lookAt);
}
updateCamera(0, true);

// ---------- input ----------
const KEYS = { ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', q: 'turnLeft', e: 'turnRight' };

function setPaused(on) {
  game.paused = on;
  game.keys = {};
  document.getElementById('paused').hidden = !on;
  document.getElementById('pause-button').textContent = on ? '▶' : '⏸';
  sfx('pause');
}
document.getElementById('pause-button').addEventListener('click', () => setPaused(!game.paused));
document.getElementById('paused').addEventListener('click', () => setPaused(false));

window.addEventListener('keydown', (e) => {
  if (e.target && e.target.tagName === 'INPUT') return;   // picking a colour in the wardrobe
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (wardrobe.isOpen || !furniturePanel.hidden) {
    if (key === 'Escape') { wardrobe.open(false); furniturePanel.hidden = true; }
    return;
  }
  if (key === ' ' && !game.paused) { e.preventDefault(); jump(); return; }
  if (game.place !== 'restaurant') {   // in another place: no building here
    if (['b', 'r', 'f'].includes(key)) return;
    if (key === 'x' && !places.canDecorate()) return;   // Remove works in the house and the suite
  }
  if (key === 'x' && !game.paused) { setRemoving(!game.removing); return; }
  if (game.removing && key === 'Escape') { setRemoving(false); return; }
  if (game.building && !game.paused) {
    if (key === 'r') { builder.turn(); return; }
    if (key === 'Escape') { if (!builder.cancel()) builder.setBuilding(false); return; }
  }
  if (key === 'p' || key === 'Escape') { setPaused(!game.paused); return; }
  if (game.paused) return;
  if (key === 'b') { if (game.removing) setRemoving(false); builder.setBuilding(!game.building); return; }
  if (key === 'f') { sitNearby(); return; }
  if (KEYS[key]) {
    game.keys[KEYS[key]] = true;
    game.target = null; game.path = null; game.sitOn = null;
    if (game.sitting && ['up', 'down', 'left', 'right'].includes(KEYS[key])) standUp();
    e.preventDefault();
  }
});
window.addEventListener('keyup', (e) => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (KEYS[key]) game.keys[KEYS[key]] = false;
});
window.addEventListener('blur', () => { game.keys = {}; });

// drag to turn the camera, a short click to walk there
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let drag = null;
renderer.domElement.addEventListener('pointerdown', (e) => {
  drag = { x: e.clientX, y: e.clientY, moved: 0 };
  renderer.domElement.setPointerCapture(e.pointerId);
});
renderer.domElement.addEventListener('pointermove', (e) => {
  if (game.building && !game.paused && (!drag || drag.moved <= 6)) builder.hover(e);
  if (!drag || game.paused) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.moved += Math.abs(dx) + Math.abs(dy);
  drag.x = e.clientX; drag.y = e.clientY;
  if (drag.moved > 6) {
    game.cam.yaw -= dx * 0.008;
    game.cam.pitch = Math.max(0.25, Math.min(1.35, game.cam.pitch + dy * 0.006));
  }
});
renderer.domElement.addEventListener('pointerup', (e) => {
  if (drag && drag.moved <= 6 && !game.paused) {
    if (game.place !== 'restaurant') { const t = places.click(e, camera); if (t) showMarker(t); showCoins(); }
    else if (game.removing) builder.removeClick(e);
    else if (game.building) builder.click(e);
    else walkToClick(e);
  }
  drag = null;
});
renderer.domElement.addEventListener('wheel', (e) => {
  e.preventDefault();
  game.cam.distance = Math.max(4, Math.min(18, game.cam.distance * (1 + e.deltaY * 0.001)));
}, { passive: false });

function walkToClick(e) {
  pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  game.sitOn = null;
  // clicked a chair, stool or sofa? Mee walks there and sits down
  const seatHit = raycaster.intersectObjects(builder.placed.map((en) => en.object), true)[0];
  if (seatHit) {
    let o = seatHit.object;
    while (o && !o.userData.placed) o = o.parent;
    const entry = o && o.userData.placed;
    if (entry && ITEMS[entry.id].kind === 'seat') {
      const [cx, cz] = builder.cellOf(seatHit.point.x, seatHit.point.z);
      const cell = builder.solidAt(cx, cz) === entry ? [cx, cz] : [entry.cx, entry.cz];
      if (seatFree(cell)) {
        if (game.sitting) standUp();
        game.sitOn = { entry, cell };
        walkNextTo(cell[0], cell[1]);
        if (game.target) { sfx('tick'); showMarker(game.target); }
        else sitDown(entry, cell);   // already right next to it
        return;
      }
    }
  }
  const hit = raycaster.intersectObject(room.floor)[0];
  if (!hit) return;
  if (game.sitting) standUp();
  game.target = clampToRoom(hit.point.clone());
  // find a way around the furniture
  const [cx, cz] = builder.cellOf(game.target.x, game.target.z);
  if (builder.isSolid(cx, cz)) {
    // clicked on furniture (like the oven): walk to the free square next to it closest to Mee
    let best = null;
    for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const nx = cx + dx, nz = cz + dz;
      if (nx < 0 || nz < 0 || nx >= ROOM.width || nz >= ROOM.depth || builder.isSolid(nx, nz)) continue;
      const p = builder.findPath(mee.position.x, mee.position.z, nx, nz);
      if (p && (!best || p.length < best.length)) best = p;
    }
    game.path = best;
    game.target = best && best.length ? best[best.length - 1].clone() : null;
  } else {
    game.path = builder.findPath(mee.position.x, mee.position.z, cx, cz);
    if (game.path && game.path.length) game.path[game.path.length - 1] = game.target.clone();
  }
  if (!game.target) return;
  sfx('tick');
  showMarker(game.target);
}

function walkNextTo(cx, cz) {
  let best = null;
  for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const nx = cx + dx, nz = cz + dz;
    if (nx < 0 || nz < 0 || nx >= ROOM.width || nz >= ROOM.depth || builder.isSolid(nx, nz)) continue;
    const p = builder.findPath(mee.position.x, mee.position.z, nx, nz);
    if (p && (!best || p.length < best.length)) best = p;
  }
  game.path = best;
  game.target = best && best.length ? best[best.length - 1].clone() : null;
}

// ---------- sitting down ----------
const SEAT_HEIGHT = { chair: 0.47, stool: 0.48, sofa: 0.5 };

function seatFree(cell) {
  const key = cell[0] + ',' + cell[1];
  return !service.customers.some((c) => c.seat && c.seat.key === key);
}

function sitDown(entry, cell) {
  game.standPos = mee.position.clone();
  game.sitting = { entry, key: cell[0] + ',' + cell[1] };
  game.sitOn = null;
  game.target = null;
  game.path = null;
  const c = builder.cellCentre(cell[0], cell[1]);
  mee.position.set(c.x, (SEAT_HEIGHT[entry.id] || 0.47) - 0.42, c.z);
  mee.rotation.y = entry.object.rotation.y;   // face the way the seat faces
  for (const leg of mee.userData.legs) leg.rotation.x = -Math.PI / 2;
  mee.userData.body.position.y = 0;
  sfx('pop');
}

function standUp() {
  if (!game.sitting) return;
  game.sitting = null;
  mee.position.copy(game.standPos || mee.position);
  mee.position.y = 0;
  for (const leg of mee.userData.legs) leg.rotation.x = 0;
}

// F sits on the nearest free seat (or stands up)
function sitNearby() {
  if (game.sitting) { standUp(); return; }
  let best = null, bestD = 1.3;
  for (const entry of builder.placed) {
    if (ITEMS[entry.id].kind !== 'seat') continue;
    const f = entry.rot % 2 ? { w: ITEMS[entry.id].d, d: ITEMS[entry.id].w } : { w: ITEMS[entry.id].w, d: ITEMS[entry.id].d };
    for (let cx = entry.cx; cx < entry.cx + f.w; cx++) for (let cz = entry.cz; cz < entry.cz + f.d; cz++) {
      const c = builder.cellCentre(cx, cz);
      const d = Math.hypot(c.x - mee.position.x, c.z - mee.position.z);
      if (d < bestD && seatFree([cx, cz])) { bestD = d; best = { entry, cell: [cx, cz] }; }
    }
  }
  if (best) sitDown(best.entry, best.cell);
  else sfx('nope');
}

// a little pink ring where you clicked
const marker = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.26, 24), new THREE.MeshBasicMaterial({ color: '#ff5fa2', transparent: true }));
marker.rotation.x = -Math.PI / 2;
marker.visible = false;
scene.add(marker);
function showMarker(p) {
  marker.position.set(p.x, 0.02, p.z);
  marker.visible = true;
  marker.material.opacity = 1;
}

function clampToRoom(p) {
  p.x = Math.max(ROOM.x0 + EDGE, Math.min(ROOM.x0 + ROOM.width - EDGE, p.x));
  p.z = Math.max(ROOM.z0 + EDGE, Math.min(ROOM.z0 + ROOM.depth - EDGE, p.z));
  p.y = 0;
  return p;
}

// ---------- moving Mee ----------
function updateMee(dt) {
  if (game.place !== 'restaurant') { places.updateMee(dt, animateWalker); return; }
  const k = game.keys;
  if (k.turnLeft) game.cam.yaw += dt * 2;
  if (k.turnRight) game.cam.yaw -= dt * 2;
  if (game.sitting) {
    // the seat was moved or sold: stand up
    if (!builder.placed.includes(game.sitting.entry)) standUp();
    else return;
  }
  // walked up to a seat she was sent to: sit down
  if (game.sitOn && !game.target) {
    const { entry, cell } = game.sitOn;
    game.sitOn = null;
    const c = builder.cellCentre(cell[0], cell[1]);
    if (builder.placed.includes(entry) && seatFree(cell) && Math.hypot(c.x - mee.position.x, c.z - mee.position.z) < 1.6) sitDown(entry, cell);
  }

  // arrow keys move Mee relative to the camera: up = away from the camera
  let mx = (k.right ? 1 : 0) - (k.left ? 1 : 0);
  let mz = (k.down ? 1 : 0) - (k.up ? 1 : 0);
  let move = null;
  if (mx || mz) {
    const yaw = game.cam.yaw;
    move = new THREE.Vector3(
      mx * Math.cos(yaw) + mz * Math.sin(yaw),
      0,
      -mx * Math.sin(yaw) + mz * Math.cos(yaw),
    ).normalize();
  } else if (game.target) {
    const goal = game.path && game.path.length ? game.path[0] : game.target;
    const to = goal.clone().sub(mee.position);
    to.y = 0;
    if (to.length() < 0.08) {
      if (game.path && game.path.length) game.path.shift();
      else { game.target = null; game.path = null; }
    }
    else move = to.normalize();
  }

  const walking = !!move;
  if (move) {
    const goal = game.path && game.path.length ? game.path[0] : game.target;
    const step = Math.min(MEE_SPEED * dt, goal && !(mx || mz) ? goal.distanceTo(mee.position) : Infinity);
    // move one direction at a time, so Mee slides along furniture instead of sticking
    const before = mee.position.clone();
    mee.position.x += move.x * step;
    clampToRoom(mee.position);
    if (builder.blockedAt(mee.position.x, mee.position.z)) mee.position.x = before.x;
    mee.position.z += move.z * step;
    clampToRoom(mee.position);
    if (builder.blockedAt(mee.position.x, mee.position.z)) mee.position.z = before.z;
    // walking to a click but stuck behind furniture: stop there
    if (game.target && !(mx || mz) && mee.position.distanceTo(before) < step * 0.2) { game.target = null; game.path = null; }
    // turn smoothly to face the way she walks
    const want = Math.atan2(move.x, move.z);
    let diff = want - mee.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    mee.rotation.y += diff * Math.min(1, dt * TURN_SPEED);
  }
  animateWalker(mee, walking, dt);
}

// ---------- Mochi, the helper cat ----------
// Mochi works with the staff cats: she serves food, clears plates and starts
// cooking (see addHelper in service.js). With nothing to do, she follows Mee.
mochi.scale.setScalar(1.25);
service.addHelper(mochi);

// ---------- main loop ----------
const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, clock.getDelta());
  if (!game.paused) {
    updateMee(dt);
    buttons.update(dt);
    service.update(dt);
    places.update(dt);
    places.grow(dt);
    updateJump(dt);
    spinExtras(mee, dt);
    builder.grow(dt);
    if (marker.visible) {
      marker.material.opacity -= dt * 1.2;
      if (marker.material.opacity <= 0) marker.visible = false;
    }
  }
  updateCamera(dt, !!game.snapCamera);
  game.snapCamera = false;
  if (game.place === 'restaurant') updateWalls(room, camera);
  else places.updateWalls(camera, updateWalls);
  renderer.render(scene, camera);
}
frame();

// for tests: run the game forward by some seconds without waiting
window.restaurant.step = (seconds) => {
  for (let t = 0; t < seconds; t += 1 / 60) { updateMee(1 / 60); updateJump(1 / 60); buttons.update(1 / 60); service.update(1 / 60); builder.grow(1 / 60); places.grow(1 / 60); }
};
