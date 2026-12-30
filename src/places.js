// Other places Mee can go: the Staff Room (where the staff cats rest
// until customers come), Mee's House (for Mee and her cats), and the Golden
// Suite (bought with coins). Each place is a little room far away from the
// restaurant; the 🚪 Go button takes Mee there.
//
// Mee walks in a straight line in these rooms and slides along furniture.
// Click a sofa, chair or throne to sit, or a bed to lie down and sleep.

import * as THREE from 'three';
import { ITEMS } from './furniture.js';
import { toon, buildCat, animateCat } from './characters.js';
import { checkerTexture, stripeTexture } from './room.js';
import { sfx } from './audio.js';

const H = 3.2;          // wall height
const EDGE = 0.3;       // Mee keeps this far from the walls
const SPEED = 3.2;
const BODY = 0.25;      // Mee's size for bumping into furniture

// ---------- little building helpers ----------
function part(geometry, color, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, toon(color));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
const box = (w, h, d, color, x, y, z) => part(new THREE.BoxGeometry(w, h, d), color, x, y, z);
const cyl = (rt, rb, h, color, x, y, z, seg = 24) => part(new THREE.CylinderGeometry(rt, rb, h, seg), color, x, y, z);
const ball = (r, color, x, y, z) => part(new THREE.SphereGeometry(r, 20, 14), color, x, y, z);

const GOLD = '#ffcf3f', GOLD_DARK = '#e0a810', GOLD_LIGHT = '#fff1a8';
function goldify(obj, shades = [GOLD, GOLD_DARK, GOLD_LIGHT]) {
  let i = 0;
  obj.traverse((o) => { if (o.isMesh) o.material = toon(shades[i++ % shades.length]); });
  return obj;
}

function textSign(text, w, color = '#d93a7f', bg = '#fff7ea') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 128);
  g.strokeStyle = '#4a2340'; g.lineWidth = 10; g.strokeRect(5, 5, 502, 118);
  g.fillStyle = color; g.font = 'bold 54px Trebuchet MS, sans-serif'; g.textAlign = 'center';
  g.fillText(text, 256, 86);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: tex }));
}

// ---------- furniture made just for these rooms ----------
const MAKE = {
  bed(colors = { frame: '#c98a5c', sheet: '#ffd7e6', blanket: '#ff8fbd', pillow: '#ffffff' }) {
    const g = new THREE.Group();
    g.add(box(1.3, 0.35, 2.1, colors.frame, 0, 0.18, 0));
    g.add(box(1.25, 0.18, 2.0, colors.sheet, 0, 0.44, 0));
    g.add(box(1.27, 0.12, 1.2, colors.blanket, 0, 0.55, 0.38));
    g.add(box(0.8, 0.16, 0.4, colors.pillow, 0, 0.6, -0.72));
    g.add(box(1.3, 1.0, 0.12, colors.frame, 0, 0.5, -1.02));
    g.add(ball(0.12, colors.blanket, 0, 1.05, -1.02));
    return g;
  },
  lockers() {
    const g = new THREE.Group();
    const colors = ['#7fd3ff', '#ff9dbf', '#9ad1a8', '#ffd23f'];
    colors.forEach((c, i) => {
      g.add(box(0.48, 1.9, 0.5, c, -0.75 + i * 0.5, 0.95, 0));
      g.add(box(0.06, 0.2, 0.04, '#4a2340', -0.62 + i * 0.5, 1.0, 0.27));
      for (let k = 0; k < 3; k++) g.add(box(0.3, 0.03, 0.02, '#ffffff', -0.75 + i * 0.5, 1.6 + k * 0.07, 0.26));
    });
    return g;
  },
  coffeeTable() {
    const g = new THREE.Group();
    g.add(box(1.2, 0.08, 0.7, '#fff7ea', 0, 0.42, 0));
    for (const [x, z] of [[-0.5, -0.25], [0.5, -0.25], [-0.5, 0.25], [0.5, 0.25]]) g.add(cyl(0.04, 0.04, 0.4, '#c98a5c', x, 0.2, z, 8));
    g.add(cyl(0.12, 0.1, 0.1, '#ffffff', -0.25, 0.51, 0));          // a cup of tea
    g.add(cyl(0.2, 0.2, 0.04, '#ffd7e6', 0.25, 0.48, 0));           // a plate of fish cookies
    for (let i = 0; i < 3; i++) g.add(ball(0.06, '#e8b98a', 0.18 + i * 0.07, 0.53, 0.02 * i));
    return g;
  },
  snackMachine() {
    const g = new THREE.Group();
    g.add(box(0.9, 1.9, 0.7, '#ff8fbd', 0, 0.95, 0));
    g.add(box(0.6, 1.1, 0.05, '#bfe9ff', -0.08, 1.2, 0.36));
    const treats = ['#ffd23f', '#9ad1a8', '#c9a7ff', '#ff9d6e', '#7fd3ff', '#ffffff'];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) g.add(ball(0.07, treats[(r + c) % 6], -0.28 + c * 0.2, 0.85 + r * 0.32, 0.4));
    g.add(box(0.14, 0.3, 0.05, '#4a2340', 0.33, 1.3, 0.36));
    return g;
  },
  noticeBoard() {
    const g = new THREE.Group();
    g.add(box(1.4, 0.9, 0.06, '#c98a5c', 0, 1.7, 0));
    g.add(box(1.3, 0.8, 0.07, '#f3d2b0', 0, 1.7, 0.01));
    const notes = ['#fff2b3', '#ffd7e6', '#d9ecff', '#d8f5ea'];
    notes.forEach((c, i) => g.add(box(0.26, 0.26, 0.02, c, -0.45 + i * 0.3, 1.7 + (i % 2 ? 0.15 : -0.12), 0.06)));
    return g;
  },
  cushion(color) {
    const g = new THREE.Group();
    const c = cyl(0.42, 0.45, 0.14, color, 0, 0.07, 0);
    g.add(c);
    return g;
  },
  catTree() {
    const g = new THREE.Group();
    g.add(box(0.9, 0.1, 0.9, '#d8c3a5', 0, 0.05, 0));
    g.add(cyl(0.12, 0.12, 1.8, '#e8d3b0', 0, 0.95, 0, 12));
    g.add(cyl(0.4, 0.4, 0.1, '#c9a7ff', 0.15, 0.9, 0.1));
    g.add(cyl(0.38, 0.38, 0.1, '#ff9dbf', -0.1, 1.5, -0.1));
    g.add(cyl(0.42, 0.42, 0.12, '#7fd3ff', 0, 1.9, 0));
    g.add(ball(0.08, '#ffd23f', 0.3, 0.6, 0.3));
    return g;
  },
  tv() {
    const g = new THREE.Group();
    g.add(box(1.6, 0.5, 0.5, '#c98a5c', 0, 0.25, 0));
    g.add(box(1.4, 0.8, 0.08, '#4a2340', 0, 0.95, 0));
    g.add(box(1.28, 0.68, 0.02, '#7fd3ff', 0, 0.95, 0.05));
    g.add(ball(0.12, '#ffd23f', 0.3, 1.05, 0.07));     // a cartoon sun on the screen
    return g;
  },
  kitchenette() {
    const g = new THREE.Group();
    g.add(box(1.8, 0.9, 0.6, '#fff7ea', 0, 0.45, 0));
    g.add(box(1.85, 0.06, 0.65, '#ff8fbd', 0, 0.92, 0));
    g.add(box(0.5, 0.05, 0.4, '#d9ecff', 0.45, 0.96, 0));
    g.add(cyl(0.12, 0.1, 0.2, '#ffffff', -0.5, 1.05, 0));
    return g;
  },
  wardrobe() {
    const g = new THREE.Group();
    g.add(box(1.4, 2.1, 0.6, '#ffffff', 0, 1.05, 0));
    g.add(box(1.46, 0.1, 0.66, '#ff8fbd', 0, 2.15, 0));
    for (const x of [-0.35, 0.35]) {
      g.add(box(0.66, 1.8, 0.04, '#ffd7e6', x, 1.05, 0.31));
      g.add(ball(0.05, '#ffcf3f', x > 0 ? 0.08 : -0.08, 1.1, 0.35));
    }
    g.add(box(0.5, 0.06, 0.04, '#ff5fa2', 0, 2.0, 0.32));
    // a little dress on the door
    g.add(cyl(0.08, 0.17, 0.3, '#7fd3ff', 0.35, 1.5, 0.36, 16));
    return g;
  },
  throne() {
    const g = new THREE.Group();
    g.add(box(1.0, 0.45, 0.9, GOLD_DARK, 0, 0.22, 0));
    g.add(box(0.9, 0.12, 0.8, '#d93a7f', 0, 0.5, 0.02));
    g.add(box(1.0, 1.5, 0.15, GOLD, 0, 1.15, -0.4));
    for (const x of [-0.45, 0.45]) g.add(box(0.12, 0.4, 0.85, GOLD, x, 0.7, 0));
    for (const x of [-0.35, 0, 0.35]) g.add(part(new THREE.ConeGeometry(0.1, 0.3, 8), GOLD_LIGHT, x, 2.0, -0.4));
    g.add(ball(0.11, '#ff5fa2', 0, 1.5, -0.32));
    return g;
  },
  chandelier() {
    const g = new THREE.Group();
    g.add(cyl(0.02, 0.02, 0.6, GOLD_DARK, 0, H - 0.3, 0, 6));
    g.add(part(new THREE.TorusGeometry(0.5, 0.05, 8, 24), GOLD, 0, H - 0.65, 0));
    g.children[1].rotation.x = Math.PI / 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.08), new THREE.MeshBasicMaterial({ color: '#fffbe0' }));
      crystal.position.set(Math.cos(a) * 0.5, H - 0.8, Math.sin(a) * 0.5);
      g.add(crystal);
    }
    const glow = new THREE.PointLight('#ffe9a8', 3, 8);
    glow.position.y = H - 0.8;
    g.add(glow);
    return g;
  },
  chest() {
    const g = new THREE.Group();
    g.add(box(0.9, 0.5, 0.6, '#a8704a', 0, 0.25, 0));
    g.add(box(0.92, 0.08, 0.62, GOLD, 0, 0.5, 0));
    const lid = box(0.9, 0.12, 0.6, '#a8704a', 0, 0.6, -0.25);
    lid.rotation.x = -0.9;
    g.add(lid);
    for (let i = 0; i < 9; i++) g.add(cyl(0.07, 0.07, 0.03, GOLD_LIGHT, -0.3 + (i % 3) * 0.3, 0.55 + Math.floor(i / 3) * 0.04, -0.1 + (i % 2) * 0.1, 12));
    g.add(ball(0.08, '#ff5fa2', -0.15, 0.62, 0.05));
    g.add(ball(0.07, '#7fd3ff', 0.2, 0.6, 0.08));
    return g;
  },
  piano() {
    const g = new THREE.Group();
    g.add(box(1.5, 1.0, 0.6, '#ffffff', 0, 0.75, 0));
    g.add(box(1.5, 0.08, 0.35, GOLD, 0, 0.85, 0.45));
    for (let i = 0; i < 12; i++) g.add(box(0.1, 0.03, 0.28, i % 3 === 1 ? '#4a2340' : '#fffdf5', -0.63 + i * 0.115, 0.9, 0.46));
    for (const x of [-0.65, 0.65]) g.add(cyl(0.05, 0.05, 0.8, GOLD_DARK, x, 0.4, 0.55, 8));
    return g;
  },
  fountain() {
    const g = new THREE.Group();
    g.add(cyl(0.7, 0.75, 0.35, GOLD_DARK, 0, 0.18, 0));
    g.add(cyl(0.6, 0.6, 0.05, '#9fe3ff', 0, 0.34, 0));
    g.add(cyl(0.1, 0.12, 0.8, GOLD, 0, 0.7, 0, 12));
    g.add(cyl(0.3, 0.1, 0.12, GOLD, 0, 1.1, 0));
    g.add(ball(0.13, '#9fe3ff', 0, 1.25, 0));
    return g;
  },
};
function catalog(id) { return ITEMS[id].build(); }

// ---------- the three places ----------
// Each piece: model, x/z inside the room (0..w, 0..d), turn, and how big it is
// for bumping into ([width, depth]). sit / lie marks where Mee can rest.
export const STAFF_ROOM_ORIGIN = new THREE.Vector3(-120, 0, 0);
const PLACES = {
  staff: {
    name: 'Staff Room', icon: '🛋️', origin: STAFF_ROOM_ORIGIN, w: 9, d: 7,
    floor: ['#d9ecff', '#ffffff'], wall: ['#e8fbf3', '#d2f3e4'], sign: 'Staff Room',
    entry: [1.2, 5.5], door: [0.15, 5.5],
    build: (add) => {
      add(MAKE.lockers(), 2.2, 0.35, 0, [2, 0.6]);
      add(MAKE.noticeBoard(), 4.5, 0.1, 0, null);
      add(MAKE.snackMachine(), 6.2, 0.45, 0, [0.9, 0.7]);
      add(catalog('sofa'), 4.5, 3.4, 0, [2, 0.9], { sit: { height: 0.5, spots: [-0.5, 0.5] } });
      add(MAKE.coffeeTable(), 4.5, 4.6, 0, [1.2, 0.7]);
      add(catalog('rug'), 4.5, 4.4, 0, null);
      add(catalog('plant'), 8.4, 0.5, 0, [0.6, 0.6]);
      add(catalog('lamp'), 8.4, 6.4, 0, [0.5, 0.5]);
      add(catalog('bookshelf'), 8.6, 3.5, -Math.PI / 2, [0.6, 2]);
      add(catalog('round-table'), 1.6, 2.6, 0, [0.9, 0.9]);
      add(catalog('chair'), 1.6, 1.8, 0, [0.6, 0.6], { sit: { height: 0.47, spots: [0] } });
    },
    // where resting staff cats lie down: cushions and cat beds first, then the floor
    rest: [[2.4, 5.6, 'cushion', '#c9a7ff'], [3.4, 6.2, 'cushion', '#ff9dbf'], [6.6, 5.8, 'bed'], [7.6, 5.0, 'cushion', '#9ad1a8'],
      [6.8, 2.4, 'bed'], [7.6, 1.6, 'cushion', '#ffd23f'], [3.2, 2.6, 'cushion', '#7fd3ff'], [5.8, 6.4, 'cushion', '#ff9d6e']],
  },
  house: {
    name: "Mee's House", icon: '🏠', origin: new THREE.Vector3(120, 0, 0), w: 11, d: 8,
    floor: ['#e8b98a', '#f3d2b0'], wall: ['#fff0e6', '#ffdcc6'], sign: "Mee's House",
    entry: [1.2, 6.5], door: [0.15, 6.5],
    build: (add) => {
      add(MAKE.bed(), 2.0, 1.4, 0, [1.3, 2.1], { lie: true });
      add(catalog('lamp'), 3.2, 0.5, 0, [0.5, 0.5]);
      add(catalog('bear'), 0.7, 0.6, Math.PI / 4, [0.6, 0.6]);
      add(MAKE.tv(), 6.2, 0.45, 0, [1.6, 0.5]);
      add(catalog('sofa'), 6.2, 3.6, Math.PI, [2, 0.9], { sit: { height: 0.5, spots: [-0.5, 0.5] } });
      add(catalog('rug'), 6.2, 2.2, 0, null);
      add(MAKE.kitchenette(), 9.7, 0.4, 0, [1.8, 0.6]);
      add(catalog('round-table'), 9.4, 2.6, 0, [0.9, 0.9]);
      add(catalog('chair'), 9.4, 3.5, Math.PI, [0.6, 0.6], { sit: { height: 0.47, spots: [0] } });
      add(MAKE.catTree(), 10.3, 7.2, 0, [0.9, 0.9]);
      add(catalog('bookshelf'), 4.5, 7.6, Math.PI, [2, 0.6]);
      add(catalog('plant'), 0.6, 4.2, 0, [0.6, 0.6]);
      add(catalog('plant'), 7.8, 7.4, 0, [0.6, 0.6]);
      add(MAKE.wardrobe(), 4.0, 0.4, 0, [1.4, 0.6], { onClick: () => hooks.wardrobe && hooks.wardrobe() });
    },
    // the house cats: they live here and nap
    pets: [[3.5, 3.4, 'cream', 'cushion', '#ff9dbf'], [8.6, 5.6, 'silver', 'bed'], [10.3, 7.2, 'calico', 'tree'], [6.2, 2.0, 'ginger', 'rug']],
  },
  suite: {
    name: 'Golden Suite', icon: '👑', origin: new THREE.Vector3(0, 0, -140), w: 11, d: 9, golden: true, price: 3000,
    floor: ['#fff1a8', '#ffffff'], wall: ['#fff7d6', '#ffe9a0'], sign: 'Golden Suite', signColor: '#c8930a',
    entry: [1.2, 7.5], door: [0.15, 7.5],
    build: (add) => {
      add(goldify(MAKE.bed({ frame: GOLD, sheet: '#fffdf5', blanket: '#ff5fa2', pillow: GOLD_LIGHT }), [GOLD, '#fffdf5', '#ff5fa2', GOLD_LIGHT, GOLD_DARK, '#ff5fa2']), 2.2, 1.5, 0, [1.3, 2.1], { lie: true });
      add(MAKE.throne(), 5.5, 0.8, 0, [1, 0.9], { sit: { height: 0.56, spots: [0] } });
      add(MAKE.chandelier(), 5.5, 4.5, 0, null);
      add(MAKE.chest(), 8.0, 0.6, 0, [0.9, 0.6]);
      add(MAKE.piano(), 9.8, 3.0, -Math.PI / 2, [0.6, 1.5]);
      add(MAKE.fountain(), 5.5, 5.0, 0, [1.4, 1.4]);
      add(goldify(catalog('sofa'), [GOLD, '#ff8fbd', GOLD_DARK]), 5.5, 8.1, Math.PI, [2, 0.9], { sit: { height: 0.5, spots: [-0.5, 0.5] } });
      add(goldify(catalog('rug'), ['#ff8fbd', GOLD]), 5.5, 2.6, 0, null);
      add(goldify(catalog('lamp')), 0.6, 0.6, 0, [0.5, 0.5]);
      add(goldify(catalog('lamp')), 10.4, 0.6, 0, [0.5, 0.5]);
      add(goldify(catalog('bear'), [GOLD, GOLD_LIGHT, GOLD_DARK]), 10.3, 8.3, -Math.PI / 4, [0.6, 0.6]);
      add(goldify(catalog('cat-bed'), [GOLD, '#ff8fbd']), 8.3, 7.8, 0, null);
      add(goldify(MAKE.wardrobe(), [GOLD_LIGHT, GOLD, '#ff8fbd', GOLD_DARK]), 3.9, 0.4, 0, [1.4, 0.6], { onClick: () => hooks.wardrobe && hooks.wardrobe() });
    },
    pets: [[8.3, 7.8, 'snow', 'bed']],
    sparkle: true,
  },
};

const hooks = {};   // things main.js plugs in, like opening the wardrobe

// ---------- furniture you can add in Mee's House and the Golden Suite ----------
// size: [width, depth] for bumping into; sit / lie: Mee can rest there.
export const SHOP = [
  { id: 'sofa', name: 'Comfy sofa', icon: '🛋️', price: 90, make: () => catalog('sofa'), size: [2, 0.9], sit: { height: 0.5, spots: [-0.5, 0.5] } },
  { id: 'chair', name: 'Pink chair', icon: '🪑', price: 20, make: () => catalog('chair'), size: [0.6, 0.6], sit: { height: 0.47, spots: [0] } },
  { id: 'stool', name: 'Cupcake stool', icon: '🧁', price: 25, make: () => catalog('stool'), size: [0.6, 0.6], sit: { height: 0.48, spots: [0] } },
  { id: 'throne', name: 'Throne', icon: '👑', price: 300, make: () => MAKE.throne(), size: [1, 0.9], sit: { height: 0.56, spots: [0] } },
  { id: 'bed', name: 'Bed', icon: '🛏️', price: 200, make: () => MAKE.bed(), size: [1.3, 2.1], lie: true },
  { id: 'coffee-table', name: 'Sofa table', icon: '☕', price: 35, make: () => catalog('coffee-table'), size: [1.7, 0.75] },
  { id: 'round-table', name: 'Round table', icon: '🍰', price: 40, make: () => catalog('round-table'), size: [0.9, 0.9] },
  { id: 'square-table', name: 'Picnic table', icon: '🧺', price: 45, make: () => catalog('square-table'), size: [0.9, 0.9] },
  { id: 'tv', name: 'TV', icon: '📺', price: 150, make: () => MAKE.tv(), size: [1.6, 0.5] },
  { id: 'piano', name: 'Piano', icon: '🎹', price: 250, make: () => MAKE.piano(), size: [1.5, 0.8] },
  { id: 'fountain', name: 'Fountain', icon: '⛲', price: 300, make: () => MAKE.fountain(), size: [1.4, 1.4] },
  { id: 'chest', name: 'Treasure chest', icon: '💰', price: 180, make: () => MAKE.chest(), size: [0.9, 0.6] },
  { id: 'cat-tree', name: 'Cat tree', icon: '🐈', price: 120, make: () => MAKE.catTree(), size: [0.9, 0.9] },
  { id: 'cat-bed', name: 'Cat bed', icon: '🐾', price: 35, make: () => catalog('cat-bed'), size: null },
  { id: 'cushion', name: 'Cushion', icon: '🟣', price: 15, make: () => MAKE.cushion(['#c9a7ff', '#ff9dbf', '#9ad1a8', '#ffd23f', '#7fd3ff'][Math.floor(Math.random() * 5)]), size: null },
  { id: 'kitchenette', name: 'Little kitchen', icon: '🍳', price: 160, make: () => MAKE.kitchenette(), size: [1.8, 0.6] },
  { id: 'snacks', name: 'Snack machine', icon: '🍬', price: 140, make: () => MAKE.snackMachine(), size: [0.9, 0.7] },
  { id: 'bookshelf', name: 'Bookshelf', icon: '📚', price: 70, make: () => catalog('bookshelf'), size: [2, 0.6] },
  { id: 'plant', name: 'Plant', icon: '🪴', price: 15, make: () => catalog('plant'), size: [0.6, 0.6] },
  { id: 'lamp', name: 'Heart lamp', icon: '💡', price: 30, make: () => catalog('lamp'), size: [0.5, 0.5] },
  { id: 'bear', name: 'Big teddy bear', icon: '🧸', price: 60, make: () => catalog('bear'), size: [0.6, 0.6] },
  { id: 'rug', name: 'Round rug', icon: '⭕', price: 25, make: () => catalog('rug'), size: null },
  { id: 'chandelier', name: 'Chandelier', icon: '✨', price: 200, make: () => MAKE.chandelier(), size: null },
];
export const SHOP_ITEMS = Object.fromEntries(SHOP.map((x) => [x.id, x]));
const DECOR_KEY = 'mees-restaurant-places';

export function createPlaces({ scene, game, mee }) {
  const places = {};

  for (const [id, spec] of Object.entries(PLACES)) {
    const p = { id, ...spec, group: new THREE.Group(), walls: [], solids: [], seats: [], restSpots: [], pets: [], sparkles: null, clickables: [], added: [] };
    p.group.position.copy(spec.origin);
    scene.add(p.group);
    const W = spec.w, D = spec.d;
    // grass around it
    const grass = new THREE.Mesh(new THREE.CircleGeometry(30, 40), toon('#bfe8b0'));
    grass.rotation.x = -Math.PI / 2;
    grass.position.set(W / 2, -0.02, D / 2);
    p.group.add(grass);
    // floor
    const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.1, D), new THREE.MeshToonMaterial({ map: checkerTexture(spec.floor[0], spec.floor[1], [W, D]) }));
    floor.position.set(W / 2, -0.05, D / 2);
    floor.receiveShadow = true;
    p.group.add(floor);
    p.floor = floor;
    // walls (hide when they're between the camera and the room, like the restaurant)
    const walls = [
      { w: W + 0.3, x: W / 2, z: 0, rotY: 0, out: new THREE.Vector3(0, 0, -1) },
      { w: W + 0.3, x: W / 2, z: D, rotY: 0, out: new THREE.Vector3(0, 0, 1) },
      { w: D + 0.3, x: 0, z: D / 2, rotY: Math.PI / 2, out: new THREE.Vector3(-1, 0, 0) },
      { w: D + 0.3, x: W, z: D / 2, rotY: Math.PI / 2, out: new THREE.Vector3(1, 0, 0) },
    ];
    for (const ws of walls) {
      const g = new THREE.Group();
      g.position.set(ws.x, 0, ws.z);
      g.rotation.y = ws.rotY;
      const tex = stripeTexture(spec.wall[0], spec.wall[1]);
      tex.repeat.set(ws.w * 1.2, 1);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(ws.w, H, 0.15), new THREE.MeshToonMaterial({ map: tex }));
      panel.position.y = H / 2;
      panel.receiveShadow = true;
      g.add(panel);
      g.add(box(ws.w, 0.35, 0.2, spec.golden ? GOLD_DARK : '#c98a5c', 0, 0.175, 0));
      g.add(box(ws.w, 0.12, 0.22, spec.golden ? GOLD : '#ff8fbd', 0, H - 0.06, 0));
      p.group.add(g);
      p.walls.push({ group: g, out: ws.out, world: new THREE.Vector3() });
    }
    // sign on the back wall, door on the left wall (it takes Mee back to the restaurant)
    const sign = textSign(spec.sign, 2.6, spec.signColor);
    sign.position.set(W / 2, 2.55, 0.1);
    p.walls[0].group.parent.add(sign);
    const left = p.walls[2].group;
    const doorX = D / 2 - spec.door[1];
    left.add(box(1.3, 2.3, 0.28, spec.golden ? GOLD : '#9fe3d6', doorX, 1.15, 0));
    left.add(box(1.5, 0.15, 0.24, spec.golden ? GOLD_DARK : '#c98a5c', doorX, 2.35, 0));
    const mat = new THREE.Mesh(new THREE.CircleGeometry(0.45, 24), new THREE.MeshBasicMaterial({ color: '#ff8fbd' }));
    mat.rotation.x = -Math.PI / 2;
    mat.position.set(0.55, 0.01, spec.door[1]);
    p.group.add(mat);
    const exitLabel = textSign('◀ Restaurant', 1.2);
    exitLabel.position.set(0.12, 2.75, spec.door[1]);
    exitLabel.rotation.y = Math.PI / 2;
    p.group.add(exitLabel);
    p.exit = new THREE.Vector3(0.55, 0, spec.door[1]);

    // furniture
    const add = (model, x, z, rotY, size, opts = {}) => {
      model.position.set(x, 0, z);
      model.rotation.y = rotY;
      p.group.add(model);
      if (size) {
        const turned = Math.abs(Math.sin(rotY)) > 0.7;
        const [sw, sd] = turned ? [size[1], size[0]] : size;
        p.solids.push({ x0: x - sw / 2, x1: x + sw / 2, z0: z - sd / 2, z1: z + sd / 2 });
      }
      if (opts.sit) {
        for (const off of opts.sit.spots) {
          p.seats.push({ model, kind: 'sit', height: opts.sit.height, x: x + Math.cos(rotY) * off, z: z - Math.sin(rotY) * off, faceY: rotY,
            stand: new THREE.Vector3(x + Math.cos(rotY) * off + Math.sin(rotY) * 0.9, 0, z - Math.sin(rotY) * off + Math.cos(rotY) * 0.9) });
        }
      }
      if (opts.onClick) p.clickables.push({ model, fn: opts.onClick });
      if (opts.lie) p.seats.push({ model, kind: 'lie', x, z, height: 0.62, faceY: rotY, stand: new THREE.Vector3(x + 1.0, 0, z + 0.4) });
    };
    p.add = add;
    spec.build(add);
    for (const r of spec.rest || []) {
      if (r[2] === 'cushion') add(MAKE.cushion(r[3]), r[0], r[1], 0, null);
      if (r[2] === 'bed') add(catalog('cat-bed'), r[0], r[1], 0, null);
      p.restSpots.push(new THREE.Vector3(r[0], r[2] === 'cushion' ? 0.12 : 0.1, r[1]));
    }
    for (const [x, z, coat, on, color] of spec.pets || []) {
      if (on === 'cushion') add(MAKE.cushion(color), x, z, 0, null);
      if (on === 'bed') add(catalog('cat-bed'), x, z, 0, null);
      const cat = buildCat(coat);
      cat.position.set(x, on === 'tree' ? 1.97 : on === 'rug' ? 0.02 : 0.12, z);
      cat.rotation.y = Math.random() * Math.PI * 2;
      p.group.add(cat);
      cat.userData.petName = coat[0].toUpperCase() + coat.slice(1);
      p.pets.push(cat);
    }
    if (spec.sparkle) {   // golden sparkles floating in the air
      p.sparkles = new THREE.Group();
      for (let i = 0; i < 40; i++) {
        const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.05), new THREE.MeshBasicMaterial({ color: i % 3 ? GOLD_LIGHT : '#ffffff' }));
        s.position.set(Math.random() * W, 0.3 + Math.random() * 2.6, Math.random() * D);
        s.userData.speed = 0.2 + Math.random() * 0.4;
        p.sparkles.add(s);
      }
      p.group.add(p.sparkles);
    }
    // a little "z z z" for sleeping cats
    p.zzz = [];
    places[id] = p;
  }

  // the restaurant's staff door (left wall, square 0,1): cats go in and out here
  const STAFF_DOOR_CELL = [0, 1];

  // ---------- going places ----------
  const toWorld = (p, v) => v.clone().add(p.origin);
  function go(id) {
    const from = game.place || 'restaurant';
    if (id === from) return;
    stand();
    game.target = null; game.path = null; game.sitOn = null;
    if (id === 'restaurant') {
      const back = from === 'staff' ? new THREE.Vector3(-4.6, 0, -3.5) : new THREE.Vector3(-4.6, 0, 2.5);
      mee.position.copy(back);
      mee.rotation.y = Math.PI / 2;
    } else {
      const p = places[id];
      mee.position.copy(toWorld(p, new THREE.Vector3(p.entry[0], 0, p.entry[1])));
      mee.rotation.y = Math.PI / 2;
    }
    game.place = id;
    game.snapCamera = true;
    document.body.classList.toggle('away', id !== 'restaurant');
    sfx('pop');
    if (onGo) onGo(id);
  }
  let onGo = null;

  // ---------- Mee walking around in a place ----------
  const here = () => places[game.place];
  function local(v) { return v.clone().sub(here().origin); }
  function blocked(lx, lz) {
    for (const s of here().solids) {
      if (lx > s.x0 - BODY && lx < s.x1 + BODY && lz > s.z0 - BODY && lz < s.z1 + BODY) return true;
    }
    return false;
  }
  function clampLocal(v) {
    const p = here();
    v.x = Math.max(EDGE, Math.min(p.w - EDGE, v.x));
    v.z = Math.max(EDGE, Math.min(p.d - EDGE, v.z));
    return v;
  }

  function sit(seat) {
    const p = here();
    game.placeSeat = seat;
    game.target = null;
    const w = toWorld(p, new THREE.Vector3(seat.x, 0, seat.z));
    if (seat.kind === 'lie') {
      // lie down on the bed with her head on the pillow
      mee.rotation.set(-Math.PI / 2, 0, 0);
      mee.position.set(w.x, seat.height + 0.12, w.z + 0.72);
      for (const leg of mee.userData.legs) leg.rotation.x = 0;
      zzz.visible = true;
      zzz.position.set(w.x + 0.3, seat.height + 0.9, w.z - 0.6);
    } else {
      mee.position.set(w.x, seat.height - 0.42, w.z);
      mee.rotation.set(0, seat.faceY, 0);
      for (const leg of mee.userData.legs) leg.rotation.x = -Math.PI / 2;
    }
    mee.userData.body.position.y = 0;
    sfx('pop');
  }
  function stand() {
    const seat = game.placeSeat;
    if (!seat) return;
    game.placeSeat = null;
    zzz.visible = false;
    mee.rotation.set(0, mee.rotation.y, 0);
    if (seat.kind === 'lie') mee.rotation.y = 0;
    mee.position.copy(toWorld(here(), seat.stand));
    mee.position.y = 0;
    for (const leg of mee.userData.legs) leg.rotation.x = 0;
  }

  // "z z z" over Mee when she sleeps
  const zc = document.createElement('canvas');
  zc.width = 128; zc.height = 128;
  const zg = zc.getContext('2d');
  zg.fillStyle = '#7f6bd6'; zg.font = 'bold 44px Trebuchet MS';
  zg.fillText('z', 20, 110); zg.fillText('z', 55, 75); zg.fillText('Z', 85, 40);
  const ztex = new THREE.CanvasTexture(zc);
  ztex.colorSpace = THREE.SRGBColorSpace;
  const zzz = new THREE.Sprite(new THREE.SpriteMaterial({ map: ztex, depthTest: false }));
  zzz.scale.set(0.6, 0.6, 1);
  zzz.visible = false;
  scene.add(zzz);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  function click(e, camera) {
    const p = here();
    pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    if (game.removing) { removeAt(); return null; }
    // clicked the wardrobe (or something else that does a thing)?
    const cm = p.clickables.map((c) => c.model);
    const ch = raycaster.intersectObjects(cm, true)[0];
    if (ch) {
      let o = ch.object;
      while (o && !cm.includes(o)) o = o.parent;
      const c = p.clickables.find((x) => x.model === o);
      if (c) { c.fn(); return null; }
    }
    // clicked something to sit or lie on?
    const models = [...new Set(p.seats.map((s) => s.model))];
    const hit = raycaster.intersectObjects(models, true)[0];
    if (hit) {
      let o = hit.object;
      while (o && !models.includes(o)) o = o.parent;
      const lp = local(hit.point);
      const seat = p.seats.filter((s) => s.model === o).sort((a, b) => Math.hypot(a.x - lp.x, a.z - lp.z) - Math.hypot(b.x - lp.x, b.z - lp.z))[0];
      if (seat) {
        stand();
        game.goSeat = seat;
        game.target = toWorld(p, seat.stand);
        sfx('tick');
        return;
      }
    }
    const fh = raycaster.intersectObject(p.floor)[0];
    if (!fh) return;
    stand();
    game.goSeat = null;
    game.target = toWorld(p, clampLocal(local(fh.point).setY(0)));
    sfx('tick');
    return game.target;
  }

  function updateMee(dt, animateWalker) {
    const p = here();
    const k = game.keys;
    if (k.turnLeft) game.cam.yaw += dt * 2;
    if (k.turnRight) game.cam.yaw -= dt * 2;
    let mx = (k.right ? 1 : 0) - (k.left ? 1 : 0);
    let mz = (k.down ? 1 : 0) - (k.up ? 1 : 0);
    if (game.placeSeat) {
      if (mx || mz) stand();
      else return;
    }
    let move = null;
    if (mx || mz) {
      game.target = null; game.goSeat = null;
      const yaw = game.cam.yaw;
      move = new THREE.Vector3(mx * Math.cos(yaw) + mz * Math.sin(yaw), 0, -mx * Math.sin(yaw) + mz * Math.cos(yaw)).normalize();
    } else if (game.target) {
      const to = game.target.clone().sub(mee.position);
      to.y = 0;
      if (to.length() < 0.08) {
        game.target = null;
        if (game.goSeat) { const s = game.goSeat; game.goSeat = null; sit(s); return; }
      } else move = to.normalize();
    }
    if (move) {
      const step = Math.min(SPEED * dt, game.target && !(mx || mz) ? game.target.distanceTo(mee.position) : Infinity);
      const before = mee.position.clone();
      const l = local(mee.position);
      const nx = l.clone(); nx.x += move.x * step; clampLocal(nx);
      if (!blocked(nx.x, nx.z)) l.x = nx.x;
      const nz = l.clone(); nz.z += move.z * step; clampLocal(nz);
      if (!blocked(nz.x, nz.z)) l.z = nz.z;
      mee.position.copy(toWorld(p, l));
      if (game.target && !(mx || mz) && mee.position.distanceTo(before) < step * 0.2) {
        // stuck on furniture: if we were going to sit there, just sit
        if (game.goSeat && mee.position.distanceTo(toWorld(p, game.goSeat.stand)) < 1.4) { const s = game.goSeat; game.goSeat = null; sit(s); return; }
        game.target = null;
      }
      const want = Math.atan2(move.x, move.z);
      let diff = want - mee.rotation.y;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      mee.rotation.y += diff * Math.min(1, dt * 10);
      // stepped on the door mat: back to the restaurant
      if (local(mee.position).distanceTo(p.exit) < 0.4 && (mx || mz || !game.target)) { go('restaurant'); return; }
    }
    animateWalker(mee, !!move, dt);
  }

  // ---------- every frame (even while Mee is in the restaurant) ----------
  let time = 0;
  function update(dt) {
    time += dt;
    for (const p of Object.values(places)) {
      for (const [i, cat] of p.pets.entries()) {
        animateCat(cat, false, dt);
        cat.scale.set(1, 0.9 + Math.sin(time * 1.5 + i) * 0.03, 1);   // breathing while napping
      }
      if (p.sparkles) for (const s of p.sparkles.children) {
        s.position.y += s.userData.speed * dt;
        s.rotation.y += dt * 3;
        if (s.position.y > H - 0.2) s.position.y = 0.2;
      }
    }
    if (zzz.visible) zzz.position.y += Math.sin(time * 2) * 0.002;
  }

  function updateWalls(camera, updateRoomWalls) {
    if (!game.place || game.place === 'restaurant') return;
    const p = here();
    // updateWalls in room.js looks at wall.group.position, so give it world positions
    updateRoomWalls({ walls: p.walls.map((w) => ({ group: { position: w.group.getWorldPosition(w.world), set visible(v) { w.group.visible = v; } }, out: w.out })) }, camera);
  }

  // ---------- the staff room, for the staff cats ----------
  // A cat with nothing to do walks to the staff door, goes in, and rests on a
  // cushion until there's a job for it.
  const staffRoom = places.staff;
  let used = new Map();   // staff cat -> rest spot index
  function restSpotFor(st) {
    if (used.has(st)) return used.get(st);
    const taken = new Set(used.values());
    let i = 0;
    while (taken.has(i)) i++;
    used.set(st, i);
    return i;
  }
  function restPosition(i) {
    const spots = staffRoom.restSpots;
    if (i < spots.length) return toWorld(staffRoom, spots[i]);
    // more cats than cushions: they nap on the floor in rows
    const j = i - spots.length;
    return toWorld(staffRoom, new THREE.Vector3(1.0 + (j % 6) * 0.75, 0, 3.6 + Math.floor(j / 6) * 0.7));
  }
  function enterStaffRoom(st) {
    const i = restSpotFor(st);
    st.model.position.copy(restPosition(i));
    st.model.rotation.y = Math.random() * Math.PI * 2;
    st.resting = true;
  }
  function leaveStaffRoom(st, doorPos) {
    used.delete(st);
    st.resting = false;
    st.model.position.copy(doorPos);
    st.model.scale.y = st.model.scale.x;
  }
  function restAnimate(st, dt) {
    animateCat(st.model, false, dt);
    st.model.scale.y = st.model.scale.x * (0.9 + Math.sin(time * 1.5 + (used.get(st) || 0)) * 0.03);
  }

  // ---------- adding furniture (Mee's House and the Golden Suite) ----------
  let decor = {};
  try { decor = JSON.parse(localStorage.getItem(DECOR_KEY)) || {}; } catch (e) { decor = {}; }
  const storeDecor = () => {
    for (const p of Object.values(places)) decor[p.id] = p.added.map(({ id, x, z, rot }) => ({ id, x, z, rot }));
    try { localStorage.setItem(DECOR_KEY, JSON.stringify(decor)); } catch (e) { /* ignore */ }
  };
  function build(p, item, x, z, rot) {
    let model = item.make();
    if (p.golden) model = goldify(model, [GOLD, '#ff8fbd', GOLD_LIGHT, GOLD_DARK, '#fffdf5']);
    const before = { solids: p.solids.length, seats: p.seats.length };
    p.add(model, x, z, rot, item.size, { sit: item.sit, lie: item.lie });
    const entry = { id: item.id, x, z, rot, model, solids: p.solids.slice(before.solids), seats: p.seats.slice(before.seats) };
    p.added.push(entry);
    return entry;
  }
  for (const p of Object.values(places)) {
    for (const d of decor[p.id] || []) if (SHOP_ITEMS[d.id]) build(p, SHOP_ITEMS[d.id], d.x, d.z, d.rot);
  }
  // the nearest free spot in front of Mee for something this big
  function freeSpot(p, item, rot) {
    const [w, d] = item.size ? (Math.abs(Math.sin(rot)) > 0.7 ? [item.size[1], item.size[0]] : item.size) : [1, 1];
    const me = local(mee.position);
    const a = mee.rotation.y;
    const want = new THREE.Vector3(me.x + Math.sin(a) * 1.5, 0, me.z + Math.cos(a) * 1.5);
    let best = null;
    for (let x = w / 2 + 0.2; x <= p.w - w / 2 - 0.2; x += 0.25) {
      for (let z = d / 2 + 0.2; z <= p.d - d / 2 - 0.2; z += 0.25) {
        if (Math.hypot(x - p.exit.x, z - p.exit.z) < 1.2) continue;                 // keep the door mat clear
        if (Math.hypot(x - me.x, z - me.z) < Math.max(w, d) / 2 + 0.5) continue;    // not on top of Mee
        if (item.size && p.solids.some((s) => x + w / 2 > s.x0 && x - w / 2 < s.x1 && z + d / 2 > s.z0 && z - d / 2 < s.z1)) continue;
        const dist = Math.hypot(x - want.x, z - want.z);
        if (!best || dist < best.dist) best = { x, z, dist };
      }
    }
    return best;
  }
  function addFurniture(id) {
    const p = here();
    const item = SHOP_ITEMS[id];
    if (!p || !item) return 'nope';
    const price = p.golden ? 0 : item.price;     // everything is free in the Golden Suite
    if (game.coins < price) return 'poor';
    // face Mee (turned to the nearest quarter)
    const me = local(mee.position);
    const spot0 = freeSpot(p, item, 0);
    if (!spot0) return 'full';
    const toMee = Math.round(Math.atan2(me.x - spot0.x, me.z - spot0.z) / (Math.PI / 2)) * (Math.PI / 2);
    const spot = freeSpot(p, item, toMee) || spot0;
    const rot = freeSpot(p, item, toMee) ? toMee : 0;
    const entry = build(p, item, spot.x, spot.z, rot);
    entry.model.scale.setScalar(0.01);
    popping.push({ model: entry.model, t: 0 });
    game.coins -= price;
    storeDecor();
    sfx('star');
    return 'ok';
  }
  const popping = [];
  function removeAt() {
    const p = here();
    const models = p.added.map((e) => e.model);
    const hit = raycaster.intersectObjects(models, true)[0];
    if (!hit) { sfx('nope'); return; }
    let o = hit.object;
    while (o && !models.includes(o)) o = o.parent;
    const entry = p.added.find((e) => e.model === o);
    if (!entry) return;
    p.group.remove(entry.model);
    p.solids = p.solids.filter((x) => !entry.solids.includes(x));
    p.seats = p.seats.filter((x) => !entry.seats.includes(x));
    p.added.splice(p.added.indexOf(entry), 1);
    if (!p.golden) game.coins += SHOP_ITEMS[entry.id].price;
    storeDecor();
    sfx('buy');
    if (hooks.coins) hooks.coins();
  }
  function grow(dt) {
    for (const g of [...popping]) {
      g.t = Math.min(1, g.t + dt * 2.5);
      g.model.scale.setScalar(Math.max(0.01, g.t < 1 ? 1 + Math.sin(g.t * Math.PI) * 0.25 - (1 - g.t) : 1));
      if (g.t >= 1) popping.splice(popping.indexOf(g), 1);
    }
  }

  return {
    places, go, click, hooks, addFurniture, grow,
    canDecorate: () => !!(here() && (game.place === 'house' || game.place === 'suite')), updateMee, update, updateWalls,
    set onGo(fn) { onGo = fn; },
    get here() { return game.place || 'restaurant'; },
    isSeated: () => !!game.placeSeat,
    STAFF_DOOR_CELL, enterStaffRoom, leaveStaffRoom, restAnimate,
  };
}
