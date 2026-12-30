// Furniture you can buy and place in build mode.
// Each item takes up w x d squares of floor (1 square = 1 metre) and is
// built from simple shapes. Models are centred on (0, 0) and face +z.

import * as THREE from 'three';
import { toon } from './characters.js';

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

const WOOD = '#c98a5c', WOOD_DARK = '#a8704a';

// kind: what the item is for. Tables and chairs make seats for customers,
// kitchen things are where Mee makes food (used from step 3 on).
export const CATALOG = [
  // ---- tables and seats ----
  {
    id: 'round-table', name: 'Round table', icon: '🍰', price: 40, w: 1, d: 1, kind: 'table', group: 'Tables & seats',
    build: () => {
      const g = new THREE.Group();
      g.add(cyl(0.45, 0.45, 0.06, '#fff7ea', 0, 0.72, 0));
      g.add(cyl(0.47, 0.47, 0.03, '#ff8fbd', 0, 0.68, 0));
      g.add(cyl(0.05, 0.05, 0.68, WOOD_DARK, 0, 0.34, 0));
      g.add(cyl(0.25, 0.28, 0.04, WOOD_DARK, 0, 0.02, 0));
      return g;
    },
  },
  {
    id: 'square-table', name: 'Picnic table', icon: '🧺', price: 45, w: 1, d: 1, kind: 'table', group: 'Tables & seats',
    build: () => {
      const g = new THREE.Group();
      g.add(box(0.9, 0.06, 0.9, '#ff9dbf', 0, 0.72, 0));
      for (let i = -1; i <= 1; i += 2) g.add(box(0.9, 0.065, 0.12, '#ffffff', 0, 0.725, i * 0.24));
      for (const [x, z] of [[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]]) g.add(box(0.07, 0.7, 0.07, WOOD, x, 0.35, z));
      return g;
    },
  },
  {
    id: 'coffee-table', name: 'Sofa table', icon: '☕', price: 35, w: 2, d: 1, kind: 'table', group: 'Tables & seats', top: 0.5,
    build: () => {
      const g = new THREE.Group();
      g.add(box(1.7, 0.07, 0.75, '#fff7ea', 0, 0.45, 0));
      g.add(box(1.74, 0.03, 0.79, '#ff8fbd', 0, 0.41, 0));
      for (const [x, z] of [[-0.75, -0.3], [0.75, -0.3], [-0.75, 0.3], [0.75, 0.3]]) g.add(cyl(0.05, 0.04, 0.4, WOOD, x, 0.2, z, 10));
      g.add(ball(0.08, '#ffd23f', 0.6, 0.53, 0));   // a little candle-ball decoration
      return g;
    },
  },
  {
    id: 'chair', name: 'Pink chair', icon: '🪑', price: 20, w: 1, d: 1, kind: 'seat', group: 'Tables & seats',
    build: () => {
      const g = new THREE.Group();
      g.add(box(0.46, 0.07, 0.46, '#ff8fbd', 0, 0.44, 0));
      g.add(box(0.46, 0.5, 0.07, '#ff8fbd', 0, 0.72, -0.2));
      g.add(ball(0.08, '#ffffff', 0, 0.98, -0.2));
      for (const [x, z] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) g.add(box(0.05, 0.42, 0.05, WOOD, x, 0.21, z));
      return g;
    },
  },
  {
    id: 'stool', name: 'Cupcake stool', icon: '🧁', price: 25, w: 1, d: 1, kind: 'seat', group: 'Tables & seats',
    build: () => {
      const g = new THREE.Group();
      g.add(cyl(0.2, 0.15, 0.3, '#ffc2d6', 0, 0.15, 0));
      g.add(ball(0.24, '#fff7ea', 0, 0.38, 0));
      g.children[1].scale.set(1, 0.55, 1);
      g.add(ball(0.06, '#ff3d6e', 0, 0.52, 0));
      return g;
    },
  },
  {
    id: 'sofa', name: 'Comfy sofa', icon: '🛋️', price: 90, w: 2, d: 1, kind: 'seat', group: 'Tables & seats',
    build: () => {
      const g = new THREE.Group();
      g.add(box(1.8, 0.35, 0.75, '#a99bff', 0, 0.3, 0));
      g.add(box(1.8, 0.55, 0.22, '#8f7ff0', 0, 0.62, -0.28));
      for (const s of [-1, 1]) g.add(box(0.2, 0.5, 0.75, '#8f7ff0', s * 0.85, 0.42, 0));
      for (const s of [-1, 1]) g.add(box(0.72, 0.12, 0.6, '#cbc2ff', s * 0.37, 0.52, 0.05));
      for (const [x, z] of [[-0.8, -0.3], [0.8, -0.3], [-0.8, 0.3], [0.8, 0.3]]) g.add(cyl(0.04, 0.03, 0.14, WOOD_DARK, x, 0.07, z));
      return g;
    },
  },

  // ---- kitchen ----
  {
    id: 'counter', name: 'Bakery counter', icon: '🥐', price: 120, w: 2, d: 1, kind: 'counter', group: 'Kitchen',
    build: () => {
      const g = new THREE.Group();
      g.add(box(1.9, 0.9, 0.8, '#ffb3cf', 0, 0.45, 0));
      for (let x = -0.75; x <= 0.76; x += 0.3) g.add(box(0.06, 0.7, 0.02, '#ff8fbd', x, 0.45, 0.41));
      g.add(box(2, 0.08, 0.88, WOOD, 0, 0.94, 0));
      const glass = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.4, 0.6), new THREE.MeshToonMaterial({ color: '#d8f1ff', transparent: true, opacity: 0.55 }));
      glass.position.set(-0.25, 1.18, 0);
      g.add(glass);
      g.add(box(0.4, 0.3, 0.35, '#ffd23f', 0.68, 1.13, 0));
      g.add(box(0.3, 0.12, 0.05, '#c9f1ff', 0.68, 1.33, -0.1));
      return g;
    },
  },
  {
    id: 'oven', name: 'Oven', icon: '🍞', price: 100, w: 1, d: 1, kind: 'oven', group: 'Kitchen',
    build: () => {
      const g = new THREE.Group();
      g.add(box(0.9, 1.1, 0.8, '#ffb3a7', 0, 0.55, 0));
      g.add(box(0.66, 0.5, 0.04, '#4a2f36', 0, 0.55, 0.41));
      g.add(box(0.5, 0.06, 0.06, '#e0e4ea', 0, 0.86, 0.43));
      for (let i = -1; i <= 1; i++) g.add(cyl(0.05, 0.05, 0.05, '#ffffff', i * 0.22, 0.98, 0.41).rotateX(Math.PI / 2));
      g.add(box(0.95, 0.06, 0.85, '#ff8f80', 0, 1.13, 0));
      return g;
    },
  },
  {
    id: 'drink-machine', name: 'Drink fountain', icon: '🥤', price: 110, w: 1, d: 1, kind: 'drinks', group: 'Kitchen',
    build: () => {
      const g = new THREE.Group();
      g.add(box(0.75, 0.8, 0.6, '#9fe3d6', 0, 0.4, 0));
      g.add(box(0.75, 0.6, 0.45, '#c8f0e4', 0, 1.1, -0.07));
      for (const [x, c] of [[-0.2, '#ffffff'], [0, '#8b5a3c'], [0.2, '#ff9dbf']]) {
        g.add(box(0.14, 0.4, 0.14, c, x, 1.12, 0.12));
      }
      g.add(box(0.6, 0.04, 0.3, '#e0e4ea', 0, 0.82, 0.2));
      return g;
    },
  },
  {
    id: 'fridge', name: 'Milk fridge', icon: '🥛', price: 80, w: 1, d: 1, kind: 'fridge', group: 'Kitchen',
    build: () => {
      const g = new THREE.Group();
      g.add(box(0.85, 1.8, 0.75, '#d9f3ff', 0, 0.9, 0));
      g.add(box(0.86, 0.03, 0.77, '#a9c7d8', 0, 1.25, 0));
      g.add(box(0.05, 0.3, 0.05, '#a9c7d8', 0.32, 1.5, 0.39));
      g.add(box(0.05, 0.5, 0.05, '#a9c7d8', 0.32, 0.8, 0.39));
      g.add(box(0.26, 0.4, 0.02, '#ffffff', -0.1, 0.8, 0.38));
      return g;
    },
  },

  {
    id: 'stove', name: 'Stove', icon: '🍲', price: 120, w: 1, d: 1, kind: 'stove', group: 'Kitchen',
    build: () => {
      const g = new THREE.Group();
      g.add(box(0.9, 0.9, 0.8, '#ffd9a8', 0, 0.45, 0));
      g.add(box(0.95, 0.06, 0.85, '#e0e4ea', 0, 0.93, 0));
      for (const [x, z] of [[-0.2, -0.17], [0.2, -0.17], [-0.2, 0.17], [0.2, 0.17]]) g.add(cyl(0.14, 0.14, 0.02, '#4a2340', x, 0.97, z));
      // a pot and a frying pan
      g.add(cyl(0.16, 0.14, 0.2, '#ff8fbd', -0.2, 1.08, -0.17));
      g.add(cyl(0.17, 0.17, 0.02, '#d93a7f', -0.2, 1.19, -0.17));
      g.add(cyl(0.15, 0.13, 0.05, '#4a4a5c', 0.2, 1.0, 0.17));
      g.add(box(0.22, 0.03, 0.05, '#4a4a5c', 0.42, 1.01, 0.17));
      for (let i = -1; i <= 1; i++) g.add(cyl(0.04, 0.04, 0.04, '#ffffff', i * 0.25, 0.75, 0.41).rotateX(Math.PI / 2));
      return g;
    },
  },
  {
    id: 'tray-table', name: 'Sandwich tray', icon: '🥪', price: 90, w: 1, d: 1, kind: 'tray', group: 'Kitchen',
    build: () => {
      const g = new THREE.Group();
      g.add(box(0.9, 0.85, 0.8, '#bfe7ff', 0, 0.425, 0));
      g.add(box(0.95, 0.06, 0.85, WOOD, 0, 0.88, 0));
      g.add(box(0.6, 0.04, 0.45, '#ffffff', 0, 0.93, 0));
      g.add(box(0.2, 0.08, 0.14, '#f3d2b0', -0.12, 0.98, 0));
      g.add(box(0.2, 0.08, 0.14, '#9ad1a8', 0.12, 0.98, 0.02));
      return g;
    },
  },

  {
    id: 'cake-case', name: 'Cake case', icon: '🍰', price: 120, w: 1, d: 1, kind: 'cakes', group: 'Kitchen',
    build: () => {
      const g = new THREE.Group();
      g.add(box(0.9, 0.8, 0.8, '#ffc2d6', 0, 0.4, 0));
      g.add(box(0.95, 0.05, 0.85, WOOD, 0, 0.83, 0));
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.5, 0.7), new THREE.MeshToonMaterial({ color: '#e8f7ff', transparent: true, opacity: 0.45 }));
      glass.position.set(0, 1.1, 0);
      g.add(glass);
      g.add(cyl(0.17, 0.17, 0.16, '#fff7ea', -0.18, 0.94, 0));
      g.add(cyl(0.17, 0.17, 0.04, '#ff8fbd', -0.18, 1.03, 0));
      g.add(ball(0.04, '#ff3d6e', -0.18, 1.08, 0));
      g.add(cyl(0.15, 0.15, 0.18, '#8b5a3c', 0.2, 0.95, 0));
      g.add(cyl(0.15, 0.15, 0.04, '#ffffff', 0.2, 1.05, 0));
      return g;
    },
  },
  {
    id: 'icecream', name: 'Ice cream machine', icon: '🍦', price: 100, w: 1, d: 1, kind: 'icecream', group: 'Kitchen',
    build: () => {
      const g = new THREE.Group();
      g.add(box(0.8, 0.9, 0.7, '#fff2b3', 0, 0.45, 0));
      g.add(box(0.8, 0.55, 0.45, '#ffffff', 0, 1.2, -0.1));
      for (const [x, c] of [[-0.2, '#ff9dbf'], [0, '#fff7ea'], [0.2, '#8b5a3c']]) {
        g.add(cyl(0.06, 0.03, 0.14, '#c0c4cc', x, 0.95, 0.15));
        g.add(ball(0.08, c, x, 1.5, -0.1));
      }
      g.add(box(0.7, 0.04, 0.25, '#c0c4cc', 0, 0.9, 0.25));
      return g;
    },
  },

  {
    id: 'pizza-oven', name: 'Pizza oven', icon: '🍕', price: 140, w: 1, d: 1, kind: 'pizza', group: 'Kitchen',
    build: () => {
      const g = new THREE.Group();
      g.add(box(0.9, 0.7, 0.8, '#c98a5c', 0, 0.35, 0));
      const dome = ball(0.42, '#ff9d6e', 0, 0.7, 0);
      dome.scale.set(1, 0.85, 0.9);
      g.add(dome);
      const mouth = cyl(0.17, 0.17, 0.1, '#4a2340', 0, 0.82, 0.33);
      mouth.rotation.x = Math.PI / 2;
      g.add(mouth);
      g.add(cyl(0.06, 0.06, 0.35, '#e0e4ea', 0, 1.15, -0.1));
      return g;
    },
  },
  {
    id: 'cocoa-pot', name: 'Cocoa pot', icon: '☕', price: 90, w: 1, d: 1, kind: 'tea', group: 'Kitchen',
    build: () => {
      const g = new THREE.Group();
      g.add(box(0.85, 0.85, 0.75, '#c9a7ff', 0, 0.425, 0));
      g.add(box(0.9, 0.05, 0.8, WOOD, 0, 0.87, 0));
      const pot = ball(0.2, '#ff8fbd', 0, 1.08, 0);
      pot.scale.set(1, 0.85, 1);
      g.add(pot);
      g.add(ball(0.05, '#ffffff', 0, 1.27, 0));
      const spout = cyl(0.03, 0.05, 0.2, '#ff8fbd', 0.22, 1.1, 0);
      spout.rotation.z = -0.9;
      g.add(spout);
      for (const x of [-0.28, 0.3]) g.add(cyl(0.06, 0.05, 0.1, '#ffffff', x, 0.95, 0.2));
      return g;
    },
  },

  // ---- decorations ----
  {
    id: 'plant', name: 'Plant', icon: '🪴', price: 15, w: 1, d: 1, kind: 'decor', group: 'Decorations',
    build: () => {
      const g = new THREE.Group();
      g.add(cyl(0.2, 0.15, 0.32, '#ff9d6e', 0, 0.16, 0));
      for (const [x, y, z, r] of [[0, 0.55, 0, 0.22], [0.13, 0.45, 0.08, 0.15], [-0.12, 0.48, -0.06, 0.16], [0.02, 0.75, 0.02, 0.14]]) g.add(ball(r, '#7fcf8a', x, y, z));
      return g;
    },
  },
  {
    id: 'lamp', name: 'Heart lamp', icon: '💡', price: 30, w: 1, d: 1, kind: 'decor', group: 'Decorations',
    build: () => {
      const g = new THREE.Group();
      g.add(cyl(0.2, 0.22, 0.05, WOOD_DARK, 0, 0.025, 0));
      g.add(cyl(0.03, 0.03, 1.4, WOOD_DARK, 0, 0.72, 0));
      g.add(cyl(0.18, 0.32, 0.35, '#fff3b0', 0, 1.5, 0));
      g.add(ball(0.07, '#ff5fa2', 0, 1.74, 0));
      return g;
    },
  },
  {
    id: 'bear', name: 'Big teddy bear', icon: '🧸', price: 60, w: 1, d: 1, kind: 'decor', group: 'Decorations',
    build: () => {
      const g = new THREE.Group();
      const fur = '#d9a066';
      g.add(ball(0.32, fur, 0, 0.35, 0));
      g.add(ball(0.24, fur, 0, 0.82, 0.02));
      for (const s of [-1, 1]) {
        g.add(ball(0.09, fur, s * 0.18, 1.03, 0));
        g.add(ball(0.1, fur, s * 0.3, 0.45, 0.12));
        g.add(ball(0.11, fur, s * 0.17, 0.1, 0.22));
        g.add(ball(0.03, '#3a1d33', s * 0.08, 0.86, 0.22));
      }
      g.add(ball(0.09, '#f4dfcc', 0, 0.76, 0.22));
      g.add(ball(0.03, '#3a1d33', 0, 0.79, 0.3));
      const bow = ball(0.06, '#ff5fa2', 0, 0.6, 0.22);
      bow.scale.set(2, 0.8, 0.8);
      g.add(bow);
      return g;
    },
  },
  {
    id: 'bookshelf', name: 'Bookshelf', icon: '📚', price: 70, w: 2, d: 1, kind: 'decor', group: 'Decorations',
    build: () => {
      const g = new THREE.Group();
      g.add(box(1.8, 1.6, 0.06, WOOD, 0, 0.8, -0.4));                      // back
      for (const s of [-1, 1]) g.add(box(0.08, 1.6, 0.45, WOOD, s * 0.86, 0.8, -0.2));  // sides
      g.add(box(1.8, 0.06, 0.45, WOOD, 0, 1.6, -0.2));                     // top
      const colors = ['#ff8fbd', '#7fd3ff', '#ffd23f', '#9ad1a8', '#c9a7ff'];
      for (let row = 0; row < 3; row++) {
        g.add(box(1.65, 0.04, 0.42, WOOD_DARK, 0, 0.2 + row * 0.5, -0.17));
        for (let i = 0; i < 8; i++) g.add(box(0.14, 0.3 + (i % 3) * 0.04, 0.3, colors[(i + row) % 5], -0.65 + i * 0.18, 0.38 + row * 0.5, -0.13));
      }
      return g;
    },
  },
  {
    id: 'cat-bed', name: 'Cat bed', icon: '🐾', price: 35, w: 1, d: 1, kind: 'decor', group: 'Decorations',
    build: () => {
      const g = new THREE.Group();
      const ring = part(new THREE.TorusGeometry(0.33, 0.1, 10, 24), '#c9a7ff', 0, 0.12, 0);
      ring.rotation.x = Math.PI / 2;
      g.add(ring);
      g.add(cyl(0.34, 0.34, 0.08, '#dcc6ff', 0, 0.06, 0));
      return g;
    },
  },
  {
    id: 'rug', name: 'Round rug', icon: '⭕', price: 25, w: 2, d: 2, kind: 'rug', group: 'Decorations',
    build: () => {
      const g = new THREE.Group();
      const r1 = cyl(0.95, 0.95, 0.02, '#ffc2d6', 0, 0.011, 0, 40);
      r1.castShadow = false;
      g.add(r1);
      const r2 = cyl(0.65, 0.65, 0.022, '#fff7ea', 0, 0.012, 0, 40);
      r2.castShadow = false;
      g.add(r2);
      return g;
    },
  },
];

export const ITEMS = Object.fromEntries(CATALOG.map((item) => [item.id, item]));

// Squares an item covers when turned rot quarter turns, with (x, z) its first square.
export function footprint(item, rot) {
  const turned = rot % 2 === 1;
  return { w: turned ? item.d : item.w, d: turned ? item.w : item.d };
}
