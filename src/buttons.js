// Buy buttons on the floor. Each button sits right where its furniture will go,
// with a faint see-through preview of it. Walk Mee onto a button: if you have
// enough coins, the furniture pops up there. Buying one makes the next ones appear.

import * as THREE from 'three';
import { ITEMS, footprint } from './furniture.js';
import { ROOM } from './room.js';
import { buildCat } from './characters.js';
import { STAFF, EXTRA_JOBS } from './service.js';
import { randomCoat } from './characters.js';
import { sfx } from './audio.js';
import { STAFF_ROOM_ORIGIN } from './places.js';

// after: buttons you have to buy first before this one shows up
export const BUTTONS = [
  {
    id: 'table-2', name: 'Table for 2', icon: '🍰', price: 60, after: [],
    pieces: [{ id: 'round-table', cx: 8, cz: 5, rot: 0 }, { id: 'chair', cx: 8, cz: 4, rot: 0 }, { id: 'chair', cx: 8, cz: 6, rot: 2 }],
  },
  { id: 'drinks', name: 'Drink fountain', icon: '🥤', price: 110, after: [], pieces: [{ id: 'drink-machine', cx: 7, cz: 0, rot: 0 }] },
  { id: 'oven-2', name: 'Second oven', icon: '🍞', price: 100, after: ['table-2'], pieces: [{ id: 'oven', cx: 6, cz: 0, rot: 0 }] },
  { id: 'fridge', name: 'Milk fridge', icon: '🥛', price: 80, after: ['drinks'], pieces: [{ id: 'fridge', cx: 11, cz: 0, rot: 0 }] },
  {
    id: 'picnic', name: 'Picnic table', icon: '🧺', price: 85, after: ['table-2'],
    pieces: [{ id: 'square-table', cx: 10, cz: 8, rot: 0 }, { id: 'chair', cx: 9, cz: 8, rot: 3 }, { id: 'chair', cx: 11, cz: 8, rot: 1 }],
  },
  { id: 'sofa', name: 'Comfy sofa', icon: '🛋️', price: 90, after: ['picnic'], pieces: [{ id: 'sofa', cx: 5, cz: 9, rot: 2 }] },
  // a low table in front of the sofa, so customers can sit there too
  { id: 'sofa-table', name: 'Sofa table', icon: '☕', price: 35, after: ['sofa'], pieces: [{ id: 'coffee-table', cx: 5, cz: 8, rot: 0 }] },
  // staff cats: hiring one unlocks a new station (and its food)
  { id: 'chef', name: 'Hire chef cat', icon: '👩‍🍳', price: 150, after: ['table-2'], staff: 'chef', room: [2.8, 4.2], pieces: [] },
  { id: 'waiter', name: 'Hire waiter cat', icon: '🤵', price: 130, after: ['chef'], staff: 'waiter', room: [2.8, 4.2], pieces: [] },
  { id: 'cleaner', name: 'Hire cleaner cat', icon: '🧹', price: 110, after: ['waiter'], staff: 'cleaner', room: [2.8, 4.2], pieces: [] },
  { id: 'waitress', name: 'Hire waitress cat', icon: '🎀', price: 130, after: ['cleaner'], staff: 'waitress', room: [2.8, 4.2], pieces: [] },
  { id: 'cakes', name: 'Cake case', icon: '🍰', price: 120, after: ['waitress'], pieces: [{ id: 'cake-case', cx: 11, cz: 1, rot: 1 }] },
  { id: 'baker', name: 'Hire baker cat', icon: '🥖', price: 160, after: ['waitress'], staff: 'baker', room: [2.8, 4.2], pieces: [] },
  { id: 'pizza', name: 'Pizza oven', icon: '🍕', price: 140, after: ['baker'], pieces: [{ id: 'pizza-oven', cx: 11, cz: 6, rot: 1 }] },
  { id: 'barista', name: 'Hire barista cat', icon: '☕', price: 150, after: ['baker'], staff: 'barista', room: [2.8, 4.2], pieces: [] },
  { id: 'tea', name: 'Cocoa pot', icon: '☕', price: 90, after: ['barista'], pieces: [{ id: 'cocoa-pot', cx: 11, cz: 7, rot: 1 }] },
  { id: 'waiter2', name: 'Hire 2nd waiter', icon: '🤵', price: 180, after: ['barista'], staff: 'waiter2', room: [2.8, 4.2], pieces: [] },
  { id: 'waitress2', name: 'Hire 2nd waitress', icon: '🎀', price: 180, after: ['waiter2'], staff: 'waitress2', room: [2.8, 4.2], pieces: [] },
  { id: 'cleaner2', name: 'Hire 2nd cleaner', icon: '🧹', price: 160, after: ['waitress2'], staff: 'cleaner2', room: [2.8, 4.2], pieces: [] },
  // after all 9 staff: hire as many more as you like, each one a different cat.
  // The price goes up a little with every extra cat.
  { id: 'more-chefs', name: 'Hire another chef', icon: '👩‍🍳', price: 200, after: ['cleaner2'], repeat: 'chef', room: [2.8, 4.2], pieces: [] },
  { id: 'more-waiters', name: 'Hire another waiter', icon: '🤵', price: 200, after: ['cleaner2'], repeat: 'waiter', room: [5.0, 1.6], pieces: [] },
  { id: 'more-cleaners', name: 'Hire another cleaner', icon: '🧹', price: 180, after: ['cleaner2'], repeat: 'cleaner', room: [6.6, 4.0], pieces: [] },
  { id: 'icecream', name: 'Ice cream machine', icon: '🍦', price: 100, after: ['cleaner'], pieces: [{ id: 'icecream', cx: 11, cz: 5, rot: 1 }] },
  { id: 'stove', name: 'Stove', icon: '🍝', price: 120, after: ['chef'], pieces: [{ id: 'stove', cx: 11, cz: 2, rot: 1 }] },
  { id: 'tray', name: 'Sandwich tray', icon: '🥪', price: 90, after: ['waiter'], pieces: [{ id: 'tray-table', cx: 11, cz: 3, rot: 1 }] },
  { id: 'lamp', name: 'Heart lamp', icon: '💡', price: 30, after: ['picnic'], pieces: [{ id: 'lamp', cx: 11, cz: 4, rot: 0 }] },
  { id: 'books', name: 'Bookshelf', icon: '📚', price: 70, after: ['lamp'], pieces: [{ id: 'bookshelf', cx: 0, cz: 2, rot: 3 }] },
  { id: 'bear', name: 'Big teddy bear', icon: '🧸', price: 60, after: ['sofa'], pieces: [{ id: 'bear', cx: 11, cz: 9, rot: 2 }] },
  { id: 'cat-bed', name: 'Bed for Mochi', icon: '🐾', price: 35, after: ['books'], pieces: [{ id: 'cat-bed', cx: 3, cz: 1, rot: 0 }] },
];

// ---------- a bigger restaurant ----------
// Each "Bigger restaurant" button adds 4 more rows at the front, and new
// tables to buy there. (SIZES in room.js: 10 → 14 → 18 → 22 rows.)
const EXPANSIONS = [
  { price: 400, after: ['picnic'], spot: { cx: 4, cz: 8 } },
  { price: 800, after: ['expand-1', 'barista'], spot: { cx: 6, cz: 13 } },
  { price: 1500, after: ['expand-2', 'cleaner2'], spot: { cx: 6, cz: 17 } },
];
EXPANSIONS.forEach((e, i) => {
  const n = i + 1;
  const top = 10 + i * 4;          // first new row
  BUTTONS.push({ id: 'expand-' + n, name: 'Bigger restaurant!', icon: '🏗️', price: e.price, after: e.after, spot: e.spot, expand: true, pieces: [] });
  const round = (id, cx, price) => ({
    id, name: 'Table for 2', icon: '🍰', price, after: ['expand-' + n],
    pieces: [{ id: 'round-table', cx, cz: top + 1, rot: 0 }, { id: 'chair', cx, cz: top, rot: 0 }, { id: 'chair', cx, cz: top + 2, rot: 2 }],
  });
  const square = (id, cx, price) => ({
    id, name: 'Picnic table', icon: '🧺', price, after: ['expand-' + n],
    pieces: [{ id: 'square-table', cx, cz: top + 1, rot: 0 }, { id: 'chair', cx: cx - 1, cz: top + 1, rot: 3 }, { id: 'chair', cx: cx + 1, cz: top + 1, rot: 1 }],
  });
  const p = 60 + i * 20;
  BUTTONS.push(round(`t${n}-a`, 2, p), square(`t${n}-b`, 5, p + 25), round(`t${n}-c`, 8, p), square(`t${n}-d`, 10, p + 25));
  // sofa corners: a sofa with a sofa table in front of it
  const sofaSet = (id, cx, price) => ({
    id, name: 'Sofa + table', icon: '🛋️', price, after: ['expand-' + n],
    pieces: [{ id: 'sofa', cx, cz: top + 3, rot: 2 }, { id: 'coffee-table', cx, cz: top + 2, rot: 0 }],
  });
  BUTTONS.push(sofaSet(`t${n}-sofa-a`, 3, 110 + i * 20), sofaSet(`t${n}-sofa-b`, 9, 110 + i * 20));
  BUTTONS.push({ id: `t${n}-plant`, name: 'Plant', icon: '🪴', price: 20, after: ['expand-' + n], pieces: [{ id: 'plant', cx: 0, cz: top + 3, rot: 0 }] });
});

const STEP_ON = 0.45;     // how close Mee has to be to press a button
const STEP_OFF = 0.65;    // how far she has to walk away before it can be pressed again

function centreOf(piece) {
  const f = footprint(ITEMS[piece.id], piece.rot);
  return new THREE.Vector3(ROOM.x0 + piece.cx + f.w / 2, 0, ROOM.z0 + piece.cz + f.d / 2);
}

function labelTexture(button, canAfford, price = button.price) {
  const c = document.createElement('canvas');
  c.width = 320; c.height = 150;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(255,255,255,0.95)';
  g.strokeStyle = '#4a2340';
  g.lineWidth = 8;
  g.beginPath();
  g.roundRect(6, 6, 308, 138, 30);
  g.fill();
  g.stroke();
  g.textAlign = 'center';
  g.fillStyle = '#d93a7f';
  g.font = 'bold 40px Trebuchet MS, sans-serif';
  g.fillText(button.icon + ' ' + button.name, 160, 64, 290);
  g.fillStyle = canAfford ? '#2f9e5b' : '#e0484f';
  g.font = 'bold 44px Trebuchet MS, sans-serif';
  g.fillText('🪙 ' + price, 160, 120);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function hintTexture() {
  const c = document.createElement('canvas');
  c.width = 380; c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#fff6fb'; g.strokeStyle = '#a66bff'; g.lineWidth = 7;
  g.beginPath(); g.roundRect(5, 5, 370, 86, 26); g.fill(); g.stroke();
  g.fillStyle = '#7a3fd0'; g.font = 'bold 34px Trebuchet MS, sans-serif'; g.textAlign = 'center';
  g.fillText('🐾 Hire staff in here!', 190, 60, 350);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const PREVIEW = new THREE.MeshBasicMaterial({ color: '#bff2d3', transparent: true, opacity: 0.45, depthWrite: false });

export function createButtons({ scene, game, mee, builder }) {
  const shown = new Map();   // button id -> { button, group, pad, label, canAfford, pressed, centre }

  function makeButton(button) {
    const group = new THREE.Group();
    // hire buttons stand in the Staff Room
    const centre = button.room
      ? STAFF_ROOM_ORIGIN.clone().add(new THREE.Vector3(button.room[0], 0, button.room[1]))
      : button.spot
      ? new THREE.Vector3(ROOM.x0 + button.spot.cx + 0.5, 0, ROOM.z0 + button.spot.cz + 0.5)
      : centreOf(button.pieces[0]);
    if (button.staff || button.repeat) {   // a see-through cat waiting to be hired
      const ghost = buildCat(button.staff ? STAFF[button.staff].coat : 'snow');
      ghost.traverse((o) => { if (o.isMesh) { o.material = PREVIEW; o.castShadow = false; } });
      ghost.position.copy(centre);
      ghost.scale.setScalar(1.2);
      group.add(ghost);
    }
    // the round button
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 32), new THREE.MeshToonMaterial({ color: '#5fd38a' }));
    pad.position.set(centre.x, 0.03, centre.z);
    pad.receiveShadow = true;
    group.add(pad);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 32), new THREE.MeshToonMaterial({ color: '#ffffff' }));
    rim.rotation.x = Math.PI / 2;
    rim.position.set(centre.x, 0.06, centre.z);
    group.add(rim);
    // a see-through preview of what you get
    for (const piece of button.pieces) {
      const ghost = ITEMS[piece.id].build();
      ghost.traverse((o) => { if (o.isMesh) { o.material = PREVIEW; o.castShadow = false; o.receiveShadow = false; } });
      ghost.position.copy(centreOf(piece));
      ghost.rotation.y = -piece.rot * Math.PI / 2;
      group.add(ghost);
    }
    // the floating sign with the name and price
    const price = priceOf(button);
    const canAfford = game.coins >= price;
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture(button, canAfford, price), depthTest: false }));
    label.scale.set(1.5, 0.7, 1);
    label.position.set(centre.x, 1.7, centre.z);
    label.renderOrder = 10;
    group.add(label);
    scene.add(group);
    // a button that pops up right under Mee waits until she steps off and on again
    const underMee = Math.hypot(mee.position.x - centre.x, mee.position.z - centre.z) < STEP_OFF;
    return { button, group, pad, label, canAfford, price, pressed: underMee, centre, t: Math.random() * 6 };
  }

  // repeat buttons cost a bit more each time
  function priceOf(button) {
    if (!button.repeat) return button.price;
    const hired = builder.extraStaff.filter((x) => x.job === button.repeat).length;
    return button.price + hired * 50;
  }

  function removeShown(id) {
    const s = shown.get(id);
    scene.remove(s.group);
    s.label.material.map.dispose();
    shown.delete(id);
  }

  // which buttons should be on the floor right now
  // Buttons you can buy now (or soon) keep their squares clear: furniture
  // standing there hops out of the way, and build mode won't let
  // you put anything on them.
  let clearing = false;
  function clearButtonSpots() {
    if (clearing) return;
    clearing = true;
    const ready = BUTTONS.filter((b) => !builder.bought.has(b.id) && b.after.every((a) => builder.bought.has(a)));
    const avoid = new Set(['0,1']);   // the staff door must stay clear
    for (const b of ready) {
      for (const p of b.pieces) for (const k of builder.pieceCells(p)) avoid.add(k);
      if (b.spot) avoid.add(b.spot.cx + ',' + b.spot.cz);
    }
    builder.setKeepClear(avoid);
    // when furniture has to move, it also stays off buttons that come later
    const avoidLater = new Set(avoid);
    for (const b of BUTTONS) {
      if (builder.bought.has(b.id)) continue;
      for (const p of b.pieces) {
        const station = !['seat', 'table', 'decor', 'rug'].includes(ITEMS[p.id].kind);
        for (const k of builder.pieceCells(p)) {
          avoidLater.add(k);
          if (!station) continue;   // and keep the way to a future station clear
          const [x, z] = k.split(',').map(Number);
          for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) avoidLater.add((x + dx) + ',' + (z + dz));
        }
      }
      if (b.spot) avoidLater.add(b.spot.cx + ',' + b.spot.cz);
    }
    let moved = false;
    for (const b of ready) {
      for (const entry of builder.blockersOf(b.pieces, b.spot)) {
        if (!builder.placed.includes(entry)) continue;
        builder.moveAway(entry, avoidLater);
        moved = true;
      }
    }
    if (moved) { sfx('pop'); builder.save(); }   // save() refreshes the buttons again
    clearing = false;
  }

  function refresh() {
    clearButtonSpots();
    for (const button of BUTTONS) {
      const want = !builder.bought.has(button.id)
        && button.after.every((a) => builder.bought.has(a))
        && builder.piecesFit(button.pieces)
        && (!button.spot || !builder.isSolid(button.spot.cx, button.spot.cz));
      const s = shown.get(button.id);
      if (want && !s) shown.set(button.id, makeButton(button));
      if (!want && s) removeShown(button.id);
    }
    // repaint price colours when coins change
    for (const s of shown.values()) {
      const price = priceOf(s.button);
      const can = game.coins >= price;
      if (can !== s.canAfford || price !== s.price) {
        s.canAfford = can;
        s.price = price;
        s.label.material.map.dispose();
        s.label.material.map = labelTexture(s.button, can, price);
      }
      s.pad.material.color.set(can ? '#5fd38a' : '#ff9d9d');
    }
  }

  function update(dt) {
    for (const s of [...shown.values()]) {
      s.t += dt;
      s.label.position.y = 1.7 + Math.sin(s.t * 2.5) * 0.06;
      if (s.shake > 0) {
        s.shake -= dt;
        s.label.position.x = s.centre.x + Math.sin(s.shake * 60) * 0.06;
      } else s.label.position.x = s.centre.x;
      const d = Math.hypot(mee.position.x - s.centre.x, mee.position.z - s.centre.z);
      if (d > STEP_OFF) s.pressed = false;
      if (d < STEP_ON && !s.pressed) {
        s.pressed = true;
        if (game.building) continue;
        const price = priceOf(s.button);
        if (s.button.repeat && game.coins >= price) {
          const before = builder.snapshot();   // for the Undo button
          game.coins -= price;
          builder.hireExtra(s.button.repeat, randomCoat(), before);   // saves and refreshes; the button stays
          sfx('cat');
        } else if (game.coins >= price) {
          const before = builder.snapshot();
          game.coins -= price;
          removeShown(s.button.id);
          builder.buyPieces(s.button.id, s.button.pieces, before);   // this saves and calls refresh()
          sfx(s.button.staff ? 'cat' : 'star');
        } else {
          s.shake = 0.4;
          sfx('nope');
        }
      }
    }
  }

  // a sign on the staff door when there's a cat to hire in the Staff Room
  const hint = new THREE.Sprite(new THREE.SpriteMaterial({ map: hintTexture(), depthTest: false }));
  hint.scale.set(1.9, 0.48, 1);
  hint.position.set(ROOM.x0 + 0.9, 2.75, ROOM.z0 + 1.5);
  hint.renderOrder = 10;
  hint.visible = false;
  scene.add(hint);
  const refreshAll = () => {
    refresh();
    hint.visible = [...shown.values()].some((s) => s.button.room);
  };

  return { refresh: refreshAll, update, shown };
}
