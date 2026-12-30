// 3D food in the same soft, round style as Mee.
// Each food is about 0.3 m across and sits on y = 0.

import * as THREE from 'three';

// overlay: drawn on top of everything (for order bubbles), so it needs its own materials
function makeKit(overlay) {
  const cache = new Map();
  const mat = (color) => {
    if (!cache.has(color)) {
      cache.set(color, overlay
        ? new THREE.MeshToonMaterial({ color, depthTest: false, transparent: true })   // transparent so it draws after the bubble
        : new THREE.MeshToonMaterial({ color }));
    }
    return cache.get(color);
  };
  const add = (g, geo, color, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat(color));
    m.position.set(x, y, z);
    if (overlay) m.renderOrder = 9 + g.children.length * 0.01;   // later parts (the face) draw on top
    else m.castShadow = true;
    g.add(m);
    return m;
  };
  return { mat, add };
}

const EYE = '#3a1d33', BLUSH = '#ff9cc0';

// Food has no faces. Set FOOD_FACES to true to bring back
// the tiny smiley faces.
const FOOD_FACES = false;

// a tiny smiley face on the front at height y, distance z from the middle
function face(kit, g, y, z, size = 1) {
  if (!FOOD_FACES) return;
  for (const s of [-1, 1]) {
    const eye = kit.add(g, new THREE.SphereGeometry(0.018 * size, 10, 8), EYE, s * 0.045 * size, y, z);
    eye.scale.set(0.8, 1.2, 0.5);
    const blush = kit.add(g, new THREE.SphereGeometry(0.02 * size, 10, 8), BLUSH, s * 0.075 * size, y - 0.025 * size, z - 0.004);
    blush.scale.set(1, 0.55, 0.3);
  }
  const mouth = kit.add(g, new THREE.TorusGeometry(0.014 * size, 0.005 * size, 6, 12, Math.PI), EYE, 0, y - 0.02 * size, z);
  mouth.rotation.z = Math.PI;
}

const BUILDERS = {
  bread(kit, g) {
    const loaf = kit.add(g, new THREE.CapsuleGeometry(0.08, 0.14, 8, 16), '#e8a95c', 0, 0.09, 0);
    loaf.rotation.z = Math.PI / 2;
    loaf.scale.set(1, 1.25, 1);
    for (const x of [-0.06, 0, 0.06]) {
      const cut = kit.add(g, new THREE.BoxGeometry(0.015, 0.012, 0.12), '#fbe1b5', x, 0.18, 0);
      cut.rotation.z = 0.4;
    }
    face(kit, g, 0.09, 0.1);
  },
  soda(kit, g) {
    kit.add(g, new THREE.CylinderGeometry(0.09, 0.07, 0.22, 20), '#ff8fbd', 0, 0.11, 0);
    kit.add(g, new THREE.CylinderGeometry(0.092, 0.092, 0.03, 20), '#ffffff', 0, 0.23, 0);
    const straw = kit.add(g, new THREE.CylinderGeometry(0.012, 0.012, 0.16, 8), '#7fc8ff', 0.03, 0.3, 0);
    straw.rotation.z = -0.25;
    face(kit, g, 0.11, 0.083);
  },
  milk(kit, g) {
    kit.add(g, new THREE.CylinderGeometry(0.075, 0.065, 0.2, 20), '#ffffff', 0, 0.1, 0);
    kit.add(g, new THREE.CylinderGeometry(0.077, 0.077, 0.035, 20), '#bfe7ff', 0, 0.21, 0);
    face(kit, g, 0.1, 0.073);
  },
  pasta(kit, g) {
    kit.add(g, new THREE.CylinderGeometry(0.15, 0.11, 0.04, 24), '#ffffff', 0, 0.02, 0);
    const heap = kit.add(g, new THREE.SphereGeometry(0.11, 16, 12), '#ffd97a', 0, 0.06, 0);
    heap.scale.set(1, 0.6, 1);
    for (const [x, z] of [[-0.05, 0.02], [0.04, -0.03], [0.01, 0.05]]) {
      const noodle = kit.add(g, new THREE.TorusGeometry(0.035, 0.012, 6, 12), '#f7c95a', x, 0.11, z);
      noodle.rotation.x = Math.PI / 2;
    }
    kit.add(g, new THREE.SphereGeometry(0.04, 12, 8), '#e0484f', 0, 0.13, 0);
    face(kit, g, 0.08, 0.105);
  },
  sandwich(kit, g) {
    const tri = (color, y, h) => {
      const m = kit.add(g, new THREE.CylinderGeometry(0.13, 0.13, h, 3), color, 0, y, 0);
      m.rotation.y = Math.PI / 2;
      return m;
    };
    tri('#f6deb2', 0.025, 0.05);
    tri('#7fcf8a', 0.06, 0.02);
    tri('#ff9d9d', 0.08, 0.02);
    tri('#f6deb2', 0.115, 0.05);
    face(kit, g, 0.07, 0.068);
  },
  cake(kit, g) {
    kit.add(g, new THREE.CylinderGeometry(0.11, 0.11, 0.14, 24), '#fff7ea', 0, 0.07, 0);
    kit.add(g, new THREE.CylinderGeometry(0.115, 0.115, 0.035, 24), '#ff8fbd', 0, 0.15, 0);
    kit.add(g, new THREE.SphereGeometry(0.035, 12, 8), '#ff3d6e', 0, 0.19, 0);
    face(kit, g, 0.07, 0.11);
  },
  icecream(kit, g) {
    const cone = kit.add(g, new THREE.ConeGeometry(0.06, 0.16, 16), '#e8a95c', 0, 0.08, 0);
    cone.rotation.x = Math.PI;
    kit.add(g, new THREE.SphereGeometry(0.08, 16, 12), '#ff9dbf', 0, 0.2, 0);
    kit.add(g, new THREE.SphereGeometry(0.02, 8, 6), '#ff3d6e', 0, 0.29, 0);
    face(kit, g, 0.2, 0.076, 0.85);
  },
  pizza(kit, g) {
    kit.add(g, new THREE.CylinderGeometry(0.15, 0.15, 0.04, 24), '#e8a95c', 0, 0.02, 0);
    kit.add(g, new THREE.CylinderGeometry(0.13, 0.13, 0.045, 24), '#e0484f', 0, 0.025, 0);
    kit.add(g, new THREE.CylinderGeometry(0.115, 0.115, 0.05, 24), '#ffe08a', 0, 0.028, 0);
    for (const [x, z] of [[-0.06, -0.05], [0.07, -0.03], [0.0, -0.09]]) kit.add(g, new THREE.CylinderGeometry(0.025, 0.025, 0.06, 12), '#e0484f', x, 0.03, z);
    // a pizza looks up, so its face is on top
    const top = new THREE.Group();
    top.position.set(0, 0.06, 0.04);
    top.rotation.x = -Math.PI / 2;
    g.add(top);
    face(kit, top, 0, 0, 1.1);
  },
  cocoa(kit, g) {
    kit.add(g, new THREE.CylinderGeometry(0.08, 0.07, 0.15, 20), '#ff9dbf', 0, 0.075, 0);
    kit.add(g, new THREE.CylinderGeometry(0.075, 0.075, 0.02, 20), '#8b5a3c', 0, 0.145, 0);
    const handle = kit.add(g, new THREE.TorusGeometry(0.04, 0.012, 8, 16), '#ff9dbf', 0.09, 0.08, 0);
    handle.rotation.y = 0;
    kit.add(g, new THREE.SphereGeometry(0.035, 10, 8), '#ffffff', 0, 0.16, 0);
    face(kit, g, 0.075, 0.078);
  },
  plate(kit, g) {   // an empty plate with crumbs, left after eating
    kit.add(g, new THREE.CylinderGeometry(0.14, 0.1, 0.03, 24), '#ffffff', 0, 0.015, 0);
    kit.add(g, new THREE.TorusGeometry(0.12, 0.008, 6, 24), '#ff8fbd', 0, 0.031, 0).rotation.x = Math.PI / 2;
    for (const [x, z] of [[0.03, 0.02], [-0.04, -0.01], [0.01, -0.05]]) kit.add(g, new THREE.SphereGeometry(0.012, 6, 4), '#e8a95c', x, 0.035, z);
  },
};

const kits = { normal: makeKit(false), overlay: makeKit(true) };

export function buildFood(name, { overlay = false } = {}) {
  const g = new THREE.Group();
  (BUILDERS[name] || BUILDERS.bread)(overlay ? kits.overlay : kits.normal, g);
  return g;
}
