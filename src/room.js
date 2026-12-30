// The restaurant room: floor, walls, window and door.
// Walls between the camera and Mee are hidden, so you can always see inside
// (like looking into a dollhouse).

import * as THREE from 'three';
import { toon } from './characters.js';

// The back-left corner stays at (x0, z0). When the restaurant grows, it gets
// deeper toward the front, so everything already inside keeps its place.
export const ROOM = { x0: -6, z0: -5, width: 12, depth: 10, wallHeight: 3.2 };
export const SIZES = [10, 14, 18, 22];   // depth after 0, 1, 2, 3 expansions

export function checkerTexture(a, b, tiles) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const size = 256 / 2;
  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 2; x++) {
      ctx.fillStyle = (x + y) % 2 ? a : b;
      ctx.fillRect(x * size, y * size, size, size);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(tiles[0] / 2, tiles[1] / 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  return tex;
}

export function stripeTexture(a, b) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 8;
  const ctx = c.getContext('2d');
  ctx.fillStyle = a; ctx.fillRect(0, 0, 64, 8);
  ctx.fillStyle = b; ctx.fillRect(0, 0, 28, 8);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function box(w, h, d, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), toon(color));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function buildRoom(scene) {
  const room = { walls: [], scene };

  // outside grass, so the restaurant doesn't float in space
  const grass = new THREE.Mesh(new THREE.CircleGeometry(40, 48), toon('#bfe8b0'));
  grass.rotation.x = -Math.PI / 2;
  grass.position.y = -0.02;
  grass.receiveShadow = true;
  scene.add(grass);
  buildShell(room);
  return room;
}

// Make the restaurant a new size (the floor and walls are built again).
export function setRoomDepth(room, depth) {
  if (depth === ROOM.depth) return false;
  ROOM.depth = depth;
  buildShell(room);
  return true;
}

function buildShell(room) {
  const { width: W, depth: D, wallHeight: H, x0, z0 } = ROOM;
  const scene = room.scene;
  if (room.shell) scene.remove(room.shell);
  room.shell = new THREE.Group();
  scene.add(room.shell);
  room.walls = [];
  const cxm = x0 + W / 2, czm = z0 + D / 2;   // middle of the room

  // floor
  const floorMat = new THREE.MeshToonMaterial({ map: checkerTexture('#ffe3ef', '#fff7ea', [W, D]) });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.1, D), floorMat);
  floor.position.set(cxm, -0.05, czm);
  floor.receiveShadow = true;
  floor.name = 'floor';
  room.shell.add(floor);
  room.floor = floor;
  room.floorMat = floorMat;
  room.panels = [];

  // walls: each has an "outside" direction; it hides when the camera is out there
  const wallTex = stripeTexture('#ffe9f1', '#ffd7e6');
  const wallSpecs = [
    { name: 'back',  w: W + 0.3, x: cxm, z: z0, rotY: 0, out: new THREE.Vector3(0, 0, -1) },
    { name: 'front', w: W + 0.3, x: cxm, z: z0 + D, rotY: 0, out: new THREE.Vector3(0, 0, 1) },
    { name: 'left',  w: D + 0.3, x: x0, z: czm, rotY: Math.PI / 2, out: new THREE.Vector3(-1, 0, 0) },
    { name: 'right', w: D + 0.3, x: x0 + W, z: czm, rotY: Math.PI / 2, out: new THREE.Vector3(1, 0, 0) },
  ];
  for (const spec of wallSpecs) {
    const wall = new THREE.Group();
    wall.position.set(spec.x, 0, spec.z);
    wall.rotation.y = spec.rotY;
    const tex = wallTex.clone();
    tex.repeat.set(spec.w * 1.2, 1);
    tex.needsUpdate = true;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(spec.w, H, 0.15), new THREE.MeshToonMaterial({ map: tex }));
    panel.position.y = H / 2;
    panel.receiveShadow = true;
    panel.userData.length = spec.w;
    wall.add(panel);
    room.panels.push(panel);
    wall.add(box(spec.w, 0.35, 0.2, '#c98a5c', 0, 0.175, 0));         // wooden skirting
    wall.add(box(spec.w, 0.12, 0.22, '#ff8fbd', 0, H - 0.06, 0));     // pink trim on top
    room.shell.add(wall);
    room.walls.push({ group: wall, out: spec.out, name: spec.name });
  }

  // a window on the back wall
  const back = room.walls[0].group;
  back.add(box(2.2, 1.5, 0.18, '#ffffff', -2.5, 1.9, 0.02));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.25), new THREE.MeshBasicMaterial({ color: '#bfe9ff' }));
  glass.position.set(-2.5, 1.9, 0.12);
  back.add(glass);
  back.add(box(0.08, 1.3, 0.05, '#ffffff', -2.5, 1.9, 0.14));
  back.add(box(2, 0.08, 0.05, '#ffffff', -2.5, 1.9, 0.14));
  back.add(box(2.5, 0.12, 0.35, '#c98a5c', -2.5, 1.12, 0.15));
  // the shop sign
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512; signCanvas.height = 128;
  const sctx = signCanvas.getContext('2d');
  sctx.fillStyle = '#fff7ea'; sctx.fillRect(0, 0, 512, 128);
  sctx.strokeStyle = '#4a2340'; sctx.lineWidth = 10; sctx.strokeRect(5, 5, 502, 118);
  sctx.fillStyle = '#d93a7f'; sctx.font = 'bold 54px Trebuchet MS, sans-serif'; sctx.textAlign = 'center';
  sctx.fillText("Mee's Restaurant", 256, 88);
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshBasicMaterial({ map: signTex }));
  sign.position.set(2, 2.5, 0.1);
  back.add(sign);

  // the door on the left wall
  const left = room.walls[2].group;
  const doorX = czm - 2.5;   // the door stays at z = 2.5 however big the room is
  left.add(box(1.3, 2.3, 0.28, '#9fe3d6', doorX, 1.15, 0));
  left.add(box(1.5, 0.15, 0.24, '#c98a5c', doorX, 2.35, 0));
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), toon('#ffc93c'));
  knob.position.set(doorX + 0.45, 1.1, 0.17);
  left.add(knob);
  const knob2 = knob.clone();
  knob2.position.z = -0.17;
  left.add(knob2);
  // the staff door (square 0,1): staff cats go to the Staff Room through it
  const staffX = czm + 3.5;
  left.add(box(1.1, 2.1, 0.26, '#c9a7ff', staffX, 1.05, 0));
  left.add(box(1.3, 0.14, 0.22, '#c98a5c', staffX, 2.17, 0));
  const staffSign = document.createElement('canvas');
  staffSign.width = 256; staffSign.height = 96;
  const ssx = staffSign.getContext('2d');
  ssx.fillStyle = '#fff7ea'; ssx.fillRect(0, 0, 256, 96);
  ssx.strokeStyle = '#4a2340'; ssx.lineWidth = 8; ssx.strokeRect(4, 4, 248, 88);
  ssx.fillStyle = '#7f6bd6'; ssx.font = 'bold 40px Trebuchet MS, sans-serif'; ssx.textAlign = 'center';
  ssx.fillText('🐾 Staff', 128, 62);
  const ssTex = new THREE.CanvasTexture(staffSign);
  ssTex.colorSpace = THREE.SRGBColorSpace;
  for (const side of [1, -1]) {
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.3), new THREE.MeshBasicMaterial({ map: ssTex }));
    plate.position.set(staffX, 1.75, side * 0.15);
    if (side < 0) plate.rotation.y = Math.PI;
    left.add(plate);
  }

  if (room.style) {   // keep the colours you picked
    setFloorStyle(room, room.style.floor);
    setWallStyle(room, room.style.wall);
  }
}

// Hide walls that stand between the camera and the middle of the room.
export function updateWalls(room, camera) {
  const p = camera.position;
  for (const wall of room.walls) {
    const w = wall.group.position;
    const toCamera = new THREE.Vector3(p.x - w.x, 0, p.z - w.z);
    wall.group.visible = toCamera.dot(wall.out) < 0.5;
  }
}

// ---------- colours you can pick in build mode ----------

export const FLOOR_STYLES = {
  strawberry: ['#ffe3ef', '#fff7ea'],
  mint:       ['#d8f5ea', '#fffdf5'],
  wood:       ['#e8b98a', '#f3d2b0'],
  sky:        ['#d9ecff', '#ffffff'],
  lemon:      ['#fff2b3', '#fffbea'],
  grape:      ['#e6d9ff', '#fdf9ff'],
};

export const WALL_STYLES = {
  pink:   ['#ffe9f1', '#ffd7e6'],
  mint:   ['#e8fbf3', '#d2f3e4'],
  cream:  ['#fff8ec', '#ffeccc'],
  sky:    ['#eef6ff', '#d9eaff'],
  lilac:  ['#f5eeff', '#e6d9ff'],
  peach:  ['#fff0e6', '#ffdcc6'],
};

export function setFloorStyle(room, name) {
  room.style = { ...(room.style || {}), floor: name };
  const [a, b] = FLOOR_STYLES[name] || FLOOR_STYLES.strawberry;
  room.floorMat.map = checkerTexture(a, b, [ROOM.width, ROOM.depth]);
  room.floorMat.needsUpdate = true;
}

export function setWallStyle(room, name) {
  room.style = { ...(room.style || {}), wall: name };
  const [a, b] = WALL_STYLES[name] || WALL_STYLES.pink;
  for (const panel of room.panels) {
    const tex = stripeTexture(a, b);
    tex.repeat.set(panel.userData.length * 1.2, 1);
    panel.material.map = tex;
    panel.material.needsUpdate = true;
  }
}
