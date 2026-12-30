// Customers and cooking.
// Customers (people and cats) walk in, sit at a seat next to a table and raise
// a hand. A waiter cat, Mochi or Mee comes over to take the order (1, 2 or 3
// things). Orders show on the order board above the counter.
// Mee walks up to a station (oven, drink machine, fridge) to cook what's ordered,
// picks it up when it's ready, and walks it to the customer. They eat, pay and
// leave a tip. Customers never get impatient, and food never burns.

import * as THREE from 'three';
import { ROOM } from './room.js';
import { ITEMS } from './furniture.js';
import { buildPerson, buildCat, animateWalker, animateCat, PERSON_LOOKS, toon } from './characters.js';

// what each kind of extra hire does (the 'hire another' buttons)
export const EXTRA_JOBS = {
  chef:    { name: 'chef', job: 'cook', outfit: 'chef' },
  waiter:  { name: 'waiter', job: 'serve', outfit: 'waiter' },
  cleaner: { name: 'cleaner', job: 'clean', outfit: 'cleaner' },
};
import { sfx } from './audio.js';
import { buildFood } from './food.js';

// ---------- numbers to tune ----------
const COOK_TIME = 3;          // seconds to cook one thing
const EAT_TIME = 6;           // seconds a customer eats
const ARRIVE_GAP = [5, 9];    // seconds between new customers (random in this range)
const CUSTOMER_SPEED = 1.7;
const REACH = 0.8;            // how close Mee must be to a station (from its edge)
const SERVE_REACH = 1.3;      // how close Mee must be to a customer
const HANDS = 2;              // how many things Mee can carry
const TIP = [1, 4];
const HOW_MANY = [0.6, 0.9];  // 60% order 1 thing, 30% order 2, 10% order 3

// What each station makes. Later, staff cats will add more stations and foods.
// Every food has its own kind of station.
export const MENU = {
  bread:    { icon: '🍞', name: 'Bread', station: 'oven', price: 10 },
  soda:     { icon: '🥤', name: 'Soda', station: 'drinks', price: 8 },
  milk:     { icon: '🥛', name: 'Milk', station: 'fridge', price: 6 },
  pasta:    { icon: '🍝', name: 'Pasta', station: 'stove', price: 16 },
  sandwich: { icon: '🥪', name: 'Sandwich', station: 'tray', price: 12 },
  cake:     { icon: '🍰', name: 'Cake', station: 'cakes', price: 14 },
  icecream: { icon: '🍦', name: 'Ice cream', station: 'icecream', price: 9 },
  pizza:    { icon: '🍕', name: 'Pizza', station: 'pizza', price: 18 },
  cocoa:    { icon: '☕', name: 'Hot cocoa', station: 'tea', price: 7 },
};

// Staff cats. Mee can always do every job herself too.
// job: cook = starts cooking orders (only at the station kinds listed, if any),
// serve = brings ready food to customers, clean = clears empty plates.
// home: the floor square where they wait (and where their hire button is).
export const STAFF = {
  chef:      { name: 'Chef', coat: 'peach', job: 'cook', outfit: 'chef', home: [1, 9] },
  waiter:    { name: 'Waiter', coat: 'ash', job: 'serve', outfit: 'waiter', home: [2, 9] },
  waitress:  { name: 'Waitress', coat: 'snow', job: 'serve', outfit: 'waitress', home: [3, 9] },
  cleaner:   { name: 'Cleaner', coat: 'cocoa', job: 'clean', outfit: 'cleaner', home: [4, 9] },
  baker:     { name: 'Baker', coat: 'cream', job: 'cook', outfit: 'chef', kinds: ['oven', 'pizza', 'cakes', 'tray'], home: [7, 9] },
  barista:   { name: 'Barista', coat: 'ginger', job: 'cook', outfit: 'barista', kinds: ['drinks', 'fridge', 'tea', 'icecream'], home: [8, 9] },
  waiter2:   { name: 'Waiter', coat: 'midnight', job: 'serve', outfit: 'waiter', home: [9, 9] },
  waitress2: { name: 'Waitress', coat: 'calico', job: 'serve', outfit: 'waitress', home: [10, 9] },
  cleaner2:  { name: 'Cleaner', coat: 'silver', job: 'clean', outfit: 'cleaner', home: [1, 8] },
};
const STAFF_SPEED = 2.2;

const SEAT_HEIGHT = { chair: 0.47, stool: 0.48, sofa: 0.5 };
const DOOR_OUTSIDE = new THREE.Vector3(-7.2, 0, 2.5);
const DOOR_INSIDE = new THREE.Vector3(-5.5, 0, 2.5);

// ---------- little picture signs (emoji on a canvas) ----------
const textures = new Map();
function iconTexture(text, bubble) {
  const k = text + (bubble ? '*' : '');
  if (textures.has(k)) return textures.get(k);
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  if (bubble) {
    g.fillStyle = '#ffffff';
    g.strokeStyle = '#4a2340';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(64, 58, 48, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(52, 102); g.lineTo(64, 124); g.lineTo(74, 102);
    g.fill();
  }
  g.font = (bubble ? 60 : 84) + 'px serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 64, bubble ? 62 : 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  textures.set(k, tex);
  return tex;
}
function iconSprite(text, size = 0.5, bubble = false) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTexture(text, bubble), depthTest: false }));
  s.scale.set(size, size, 1);
  s.renderOrder = 8;
  return s;
}

// a ring that fills up while food cooks
function progressSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  s.scale.set(0.5, 0.5, 1);
  s.renderOrder = 9;
  s.userData.draw = (fraction, icon) => {
    const g = c.getContext('2d');
    g.clearRect(0, 0, 128, 128);
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(64, 64, 56, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#ffe3ef'; g.lineWidth = 12;
    g.beginPath(); g.arc(64, 64, 48, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#ff5fa2';
    g.beginPath(); g.arc(64, 64, 48, -Math.PI / 2, -Math.PI / 2 + fraction * Math.PI * 2); g.stroke();
    void icon;
    tex.needsUpdate = true;
  };
  return s;
}

// floating "+12" when you get paid
function moneyPopup(scene, text, pos) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 96;
  const g = c.getContext('2d');
  g.font = 'bold 64px Trebuchet MS, sans-serif';
  g.textAlign = 'center';
  g.lineWidth = 10; g.strokeStyle = '#ffffff'; g.strokeText(text, 128, 70);
  g.fillStyle = '#e0a400'; g.fillText(text, 128, 70);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  s.scale.set(1.2, 0.45, 1);
  s.position.copy(pos);
  s.renderOrder = 11;
  s.userData.life = 1.4;
  scene.add(s);
  return s;
}

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// little outfits so you can tell the staff apart
function dressStaff(cat, outfit) {
  const role = outfit;
  const head = cat.userData.head;
  const add = (geo, color, x, y, z) => { const m = new THREE.Mesh(geo, toon(color)); m.position.set(x, y, z); m.castShadow = true; head.add(m); return m; };
  if (role === 'chef') {
    add(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 20), '#ffffff', 0, 0.3, 0);
    for (const [x, z] of [[0, 0], [-0.1, 0.03], [0.1, 0.03], [0, -0.08]]) add(new THREE.SphereGeometry(0.13, 16, 12), '#ffffff', x, 0.43, z);
  } else if (role === 'waiter' || role === 'waitress') {
    const color = role === 'waiter' ? '#4a2340' : '#ff5fa2';
    const tie = new THREE.Group();
    tie.position.set(0, 0.5, 0.2);
    for (const sgn of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.13, 12), toon(color));
      w.position.x = sgn * 0.065;
      w.rotation.z = sgn * Math.PI / 2;
      tie.add(w);
    }
    cat.userData.body.add(tie);
    if (role === 'waitress') {
      const bow = add(new THREE.SphereGeometry(0.06, 12, 8), '#ff5fa2', 0.14, 0.26, 0.06);
      bow.scale.set(2, 0.9, 0.9);
    }
  } else if (role === 'barista') {
    const cap = add(new THREE.SphereGeometry(0.315, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.3), '#8b5a3c', 0, 0.03, 0);
    cap.scale.set(1.12, 0.95, 1);
    const brim = add(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 16, 1, false, -Math.PI / 2, Math.PI), '#8b5a3c', 0, 0.17, 0.2);
    brim.rotation.y = Math.PI / 2;
  } else if (role === 'cleaner') {
    const scarf = add(new THREE.SphereGeometry(0.315, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.32), '#7fc8ff', 0, 0.02, 0);
    scarf.scale.set(1.12, 0.95, 1);
  }
}

export function createService({ scene, game, mee, builder, onCoins, places }) {
  const customers = [];
  const stations = new Map();   // placed entry -> { cooking, t, ready, ring, readyIcon }
  const carried = [];           // foods Mee is holding: { food, sprite }
  const popups = [];
  let nextArrival = 3;
  let seats = [];               // { key, entry, x, z, faceY, height, table }
  const dirty = new Map();      // seat key -> plate sprite left on the table
  const staff = [];             // { role, model, home, job, path, carrying }

  // ---------- seats and stations come from the furniture ----------
  function refreshFurniture() {
    gatherAt = '';   // furniture moved: work out the waiting squares again
    refreshStaff();
    refreshTables();
    // seats: a seat square right next to (not diagonal) a table square
    seats = [];
    for (const entry of builder.placed) {
      const item = ITEMS[entry.id];
      if (item.kind !== 'seat') continue;
      const f = entry.rot % 2 ? { w: item.d, d: item.w } : { w: item.w, d: item.d };
      for (let cx = entry.cx; cx < entry.cx + f.w; cx++) for (let cz = entry.cz; cz < entry.cz + f.d; cz++) {
        for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
          const t = builder.solidAt(cx + dx, cz + dz);
          if (!t || ITEMS[t.id].kind !== 'table') continue;
          const c = builder.cellCentre(cx, cz);
          seats.push({ key: cx + ',' + cz, entry, x: c.x, z: c.z, faceY: Math.atan2(dx, dz), height: SEAT_HEIGHT[item.id] || SEAT_HEIGHT[entry.id] || 0.47, table: t });
          break;
        }
      }
    }
    // customers whose seat (or table) is gone get up and leave
    for (const cu of customers) {
      if (!cu.seat || cu.state === 'leaving') continue;
      const still = seats.find((s) => s.key === cu.seat.key && s.entry === cu.seat.entry && s.table === cu.seat.table);
      if (!still) leave(cu, false);
    }
    // stations
    const kinds = new Set(Object.values(MENU).map((m) => m.station));
    for (const entry of builder.placed) {
      if (kinds.has(ITEMS[entry.id].kind) && !stations.has(entry)) {
        const ring = progressSprite();
        ring.visible = false;
        scene.add(ring);
        const topY = new THREE.Box3().setFromObject(entry.object).max.y;
        stations.set(entry, { cooking: null, t: 0, ready: null, ring, readyIcon: null, cookingModel: null, topY });
      }
    }
    for (const [entry, st] of stations) {
      if (!builder.placed.includes(entry)) {
        scene.remove(st.ring);
        if (st.readyIcon) scene.remove(st.readyIcon);
        if (st.cookingModel) scene.remove(st.cookingModel);
        stations.delete(entry);
      }
    }
  }

  // ---------- table numbers and the order board ----------
  let tables = [];                  // table entries, numbered 1, 2, 3...
  const tableSigns = new Map();     // table entry -> little number sign
  function refreshTables() {
    tables = builder.placed.filter((e) => ITEMS[e.id].kind === 'table');
    for (const [e, sign] of tableSigns) if (!tables.includes(e)) { scene.remove(sign); tableSigns.delete(e); }
    tables.forEach((e, i) => {
      let sign = tableSigns.get(e);
      if (!sign || sign.userData.n !== i + 1) {
        if (sign) scene.remove(sign);
        sign = numberSprite(i + 1);
        tableSigns.set(e, sign);
        scene.add(sign);
      }
      sign.position.set(e.object.position.x, 1.12, e.object.position.z);
    });
  }
  function numberSprite(n) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.strokeStyle = '#d93a7f'; g.lineWidth = 6;
    g.beginPath(); g.arc(32, 32, 27, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#4a2340'; g.font = 'bold 34px Trebuchet MS, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 32, 34);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
    sp.scale.set(0.3, 0.3, 1);
    sp.renderOrder = 7;
    sp.userData.n = n;
    return sp;
  }
  const tableNumber = (cu) => tables.indexOf(cu.seat.table) + 1;

  // The order board floats above the cashier counter: one line per table.
  const boardCanvas = document.createElement('canvas');
  boardCanvas.width = 512;
  const boardTex = new THREE.CanvasTexture(boardCanvas);
  boardTex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Sprite(new THREE.SpriteMaterial({ map: boardTex, depthTest: false }));
  board.renderOrder = 9;
  scene.add(board);
  let boardKey = null;
  function updateBoard() {
    const counter = builder.placed.find((e) => ITEMS[e.id].kind === 'counter')
      || builder.placed.find((e) => stations.has(e));
    board.visible = !!counter;
    if (!counter) return;
    const lines = customers
      .filter((cu) => cu.seat && (cu.state === 'hand' || cu.state === 'waiting'))
      .map((cu) => ({ n: tableNumber(cu), cu }))
      .sort((a, b) => a.n - b.n);
    const key = lines.map(({ n, cu }) => n + cu.state + cu.items.join() + '/' + cu.left.join()).join('|');
    if (key !== boardKey) {
      boardKey = key;
      const ROW = 70, H = 84 + Math.max(1, lines.length) * ROW;
      if (boardCanvas.height !== H) { boardCanvas.height = H; boardTex.dispose(); }   // new size: a fresh texture
      const g = boardCanvas.getContext('2d');
      g.fillStyle = '#fff7ea'; g.strokeStyle = '#4a2340'; g.lineWidth = 8;
      g.beginPath(); g.roundRect(4, 4, 504, H - 8, 24); g.fill(); g.stroke();
      g.fillStyle = '#d93a7f'; g.font = 'bold 46px Trebuchet MS, sans-serif'; g.textBaseline = 'middle';
      g.fillText('📋 Orders', 24, 46);
      g.font = 'bold 38px Trebuchet MS, sans-serif';
      if (!lines.length) { g.fillStyle = '#b0607f'; g.fillText('No orders yet', 24, 84 + ROW / 2 - 6); }
      lines.forEach(({ n, cu }, i) => {
        const y = 84 + i * ROW + ROW / 2 - 6;
        g.fillStyle = '#4a2340';
        g.fillText('Table ' + n, 24, y);
        if (cu.state === 'hand') { g.fillStyle = '#b0607f'; g.fillText('✋ wants to order', 190, y); return; }
        // what's still coming is bright; what's already on the table is faded with a tick
        const still = [...cu.left];
        cu.items.forEach((f, j) => {
          const k = still.indexOf(f);
          const done = k < 0;
          if (!done) still.splice(k, 1);
          g.globalAlpha = done ? 0.3 : 1;
          g.font = '50px serif';
          g.fillText(MENU[f].icon, 190 + j * 76, y + 2);
          g.globalAlpha = 1;
          if (done) { g.fillStyle = '#3cb371'; g.font = 'bold 30px sans-serif'; g.fillText('✓', 222 + j * 76, y + 14); }
          g.font = 'bold 38px Trebuchet MS, sans-serif';
        });
      });
      boardTex.needsUpdate = true;
      board.scale.set(3.2, 3.2 * H / 512, 1);
    }
    const p = counter.object.position;
    board.position.set(p.x, 1.45 + board.scale.y / 2, p.z + 0.6);
  }

  function availableFoods() {
    const have = new Set([...stations.keys()].map((e) => ITEMS[e.id].kind));
    return Object.keys(MENU).filter((f) => have.has(MENU[f].station));
  }

  // ---------- customers ----------
  function spawn() {
    const taken = new Set(customers.filter((c) => c.seat).map((c) => c.seat.key));
    if (game.sitting) taken.add(game.sitting.key);   // Mee is sitting there
    const free = seats.filter((s) => !taken.has(s.key) && !dirty.has(s.key));
    if (!free.length || !availableFoods().length) return;
    const seat = pick(free);
    const isCat = Math.random() < 0.4;
    const model = isCat ? buildCat(pick(['snow', 'peach', 'ash', 'cocoa'])) : buildPerson(pick(PERSON_LOOKS));
    if (isCat) model.scale.setScalar(1.15);
    model.position.copy(DOOR_OUTSIDE);
    model.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(model);
    const cu = { model, isCat, seat, state: 'coming', path: [DOOR_INSIDE.clone()], items: [], left: [], got: [], hand: null, t: 0 };
    const way = builder.findPath(DOOR_INSIDE.x, DOOR_INSIDE.z, ...builder.cellOf(seat.x, seat.z));
    if (!way) { scene.remove(model); return; }
    cu.path.push(...way);
    customers.push(cu);
  }

  function walk(cu, dt) {
    const target = cu.path[0];
    if (!target) return true;
    const to = target.clone().sub(cu.model.position);
    to.y = 0;
    const d = to.length();
    const step = CUSTOMER_SPEED * dt;
    if (d <= step) { cu.model.position.x = target.x; cu.model.position.z = target.z; cu.path.shift(); }
    else {
      cu.model.position.addScaledVector(to.normalize(), step);
      cu.model.rotation.y = Math.atan2(to.x, to.z);
    }
    return cu.path.length === 0;
  }

  function sitDown(cu) {
    const s = cu.seat;
    cu.model.position.set(s.x, cu.isCat ? s.height - 0.08 : s.height - 0.42, s.z);
    cu.model.rotation.y = s.faceY;
    if (!cu.isCat) {
      for (const leg of cu.model.userData.legs) leg.rotation.x = -Math.PI / 2;
      cu.model.userData.body.position.y = 0;
    }
    cu.state = 'thinking';
    cu.t = rand(1, 2);
  }

  // a person lifts their right arm; cats just show the hand sign
  function handUp(cu) {
    const arm = cu.model.userData.arms && cu.model.userData.arms[1];
    if (arm) arm.rotation.z = 2.75;
  }
  function handDown(cu) {
    const arm = cu.model.userData.arms && cu.model.userData.arms[1];
    if (arm) arm.rotation.z = 0.25;
  }
  // someone came to the table: the customer says what they want
  function takeOrder(cu) {
    if (cu.state !== 'hand') return;
    const foods = availableFoods();
    if (!foods.length) { leave(cu, false); return; }
    const r = Math.random();
    const n = r < HOW_MANY[0] ? 1 : r < HOW_MANY[1] ? 2 : 3;
    cu.items = [];
    for (let i = 0; i < n; i++) cu.items.push(pick(foods));
    cu.left = [...cu.items];
    scene.remove(cu.hand);
    cu.hand = null;
    handDown(cu);
    cu.state = 'waiting';
    cu.claimed = null;
    sfx('tick');
  }

  function leave(cu, paid) {
    cu.state = 'leaving';
    if (cu.hand) { scene.remove(cu.hand); cu.hand = null; }
    for (const f of cu.got) scene.remove(f);
    cu.got = [];
    handDown(cu);
    // stand up next to the seat, then walk out of the door
    const [cx, cz] = builder.cellOf(cu.seat.x, cu.seat.z);
    cu.model.position.y = 0;
    const way = builder.findPath(cu.model.position.x, cu.model.position.z, ...builder.cellOf(DOOR_INSIDE.x, DOOR_INSIDE.z)) || [];
    cu.path = [...way, DOOR_INSIDE.clone(), DOOR_OUTSIDE.clone()];
    if (paid) {   // an empty plate stays on the table until someone clears it
      const plate = buildFood('plate');
      plate.scale.setScalar(1.1);
      plate.position.copy(cu.platePos);
      scene.add(plate);
      dirty.set(cu.seat.key, plate);
    }
    cu.seat = null;
    void cx; void cz;
  }

  function updateCustomer(cu, dt) {
    const animate = (walking) => (cu.isCat ? animateCat(cu.model, walking, dt) : animateWalker(cu.model, walking, dt));
    if (cu.state === 'coming') {
      animate(true);
      if (walk(cu, dt)) sitDown(cu);
    } else if (cu.state === 'thinking') {
      cu.t -= dt;
      if (cu.t <= 0) {
        const foods = availableFoods();
        if (!foods.length) { leave(cu, false); return; }
        // ready to order: put a hand up and wait for someone to come
        cu.state = 'hand';
        cu.hand = iconSprite('✋', 0.42);
        scene.add(cu.hand);
        handUp(cu);
        sfx('hmm');
      }
    } else if (cu.state === 'hand') {
      // never impatient: they just wait happily with a hand up
      cu.hand.position.set(cu.model.position.x, cu.model.position.y + (cu.isCat ? 1.45 : 1.9) + Math.sin(performance.now() / 200) * 0.06, cu.model.position.z);
    } else if (cu.state === 'eating') {
      cu.t -= dt;
      const left = 0.35 + 0.65 * Math.max(0, cu.t) / EAT_TIME;
      for (const f of cu.got) f.scale.setScalar(1.1 * left);   // the food gets eaten up
      if (cu.t <= 0) {
        const price = cu.items.reduce((sum, f) => sum + MENU[f].price, 0);
        const pay = price + Math.round(rand(TIP[0], TIP[1]));
        game.coins += pay;
        game.served = (game.served || 0) + 1;
        popups.push(moneyPopup(scene, '+' + pay, cu.model.position.clone().add(new THREE.Vector3(0, 1.8, 0))));
        sfx('buy');
        onCoins();
        leave(cu, true);
      }
    } else if (cu.state === 'leaving') {
      animate(true);
      if (cu.isCat) cu.model.position.y = 0;
      if (!cu.isCat) for (const leg of cu.model.userData.legs) leg.rotation.x = leg.rotation.x * 0.8;
      if (walk(cu, dt)) {
        scene.remove(cu.model);
        customers.splice(customers.indexOf(cu), 1);
      }
    }
  }

  // ---------- Mee at the stations ----------
  function distToEntry(entry, x, z) {
    const item = ITEMS[entry.id];
    const f = entry.rot % 2 ? { w: item.d, d: item.w } : { w: item.w, d: item.d };
    const x0 = -6 + entry.cx, z0 = -5 + entry.cz;
    const dx = Math.max(x0 - x, 0, x - (x0 + f.w));
    const dz = Math.max(z0 - z, 0, z - (z0 + f.d));
    return Math.hypot(dx, dz);
  }

  // how many of this food still need cooking (orders minus what's on the way)
  function stillNeeded(food) {
    let wanted = 0;
    for (const c of customers) if (c.state === 'waiting') wanted += c.left.filter((f) => f === food).length;
    let coming = carried.filter((c) => c.food === food).length;
    for (const st of stations.values()) if (st.cooking === food || st.ready === food) coming++;
    for (const sc of staff) if (sc.job && sc.job.type === 'deliver' && sc.job.food === food) coming++;
    return wanted - coming;
  }

  function updateStations(dt) {
    for (const [entry, st] of stations) {
      const kind = ITEMS[entry.id].kind;
      const top = entry.object.position;
      const near = distToEntry(entry, mee.position.x, mee.position.z) < REACH;
      if (st.cooking) {
        st.t += dt;
        const cookTime = COOK_TIME;
        const f = Math.min(1, st.t / cookTime);
        st.ring.visible = true;
        st.ring.position.set(top.x, st.topY + 0.75, top.z);
        st.ring.userData.draw(f, MENU[st.cooking].icon);
        // the food grows on top of the station while it cooks
        if (!st.cookingModel) {
          st.cookingModel = buildFood(st.cooking);
          st.cookingModel.position.set(top.x, st.topY, top.z);
          st.cookingModel.rotation.y = entry.object.rotation.y;
          scene.add(st.cookingModel);
        }
        st.cookingModel.scale.setScalar(0.3 + f * 1.0);
        if (st.t >= cookTime) {   // done! it waits here (it never burns)
          st.ready = st.cooking;
          st.cooking = null;
          st.ring.visible = false;
          st.readyIcon = st.cookingModel;
          st.cookingModel = null;
          st.readyIcon.scale.setScalar(1.3);
          sfx('star');
        }
      }
      if (st.readyIcon) st.readyIcon.position.y = st.topY + 0.02 + Math.abs(Math.sin(performance.now() / 250)) * 0.08;
      if (!near) continue;
      if (st.ready && carried.length < HANDS) {
        carried.push({ food: st.ready, sprite: st.readyIcon });
        st.ready = null;
        st.readyIcon = null;
        sfx('pop');
      }
      if (!st.cooking && !st.ready) {
        const food = Object.keys(MENU).find((f) => MENU[f].station === kind && stillNeeded(f) > 0);
        if (food) { st.cooking = food; st.t = 0; sfx('tick'); }
      }
    }
  }

  function updateCarrying() {
    // the food floats in front of Mee
    carried.forEach((c, i) => {
      const side = carried.length === 1 ? 0 : (i === 0 ? -0.22 : 0.22);
      const a = mee.rotation.y;
      c.sprite.position.set(
        mee.position.x + Math.sin(a) * 0.38 + Math.cos(a) * side,
        0.78,
        mee.position.z + Math.cos(a) * 0.38 - Math.sin(a) * side,
      );
      c.sprite.rotation.y = a;
      c.sprite.scale.setScalar(1.1);
    });
    // serve anyone close who ordered something Mee is holding
    for (const cu of customers) {
      if (Math.hypot(cu.model.position.x - mee.position.x, cu.model.position.z - mee.position.z) > SERVE_REACH) continue;
      if (cu.state === 'hand') { takeOrder(cu); continue; }   // Mee takes the order herself
      if (cu.state !== 'waiting') continue;
      for (let i = carried.length - 1; i >= 0; i--) {
        if (cu.state !== 'waiting' || !cu.left.includes(carried[i].food)) continue;
        const [c] = carried.splice(i, 1);
        serve(cu, c.food, c.sprite);
      }
    }
    // clear empty plates Mee walks past
    for (const [k, plate] of dirty) {
      if (Math.hypot(plate.position.x - mee.position.x, plate.position.z - mee.position.z) < SERVE_REACH) clearPlate(k);
    }
  }

  function serve(cu, food, sprite) {
    const i = cu.left.indexOf(food);
    if (i < 0) { scene.remove(sprite); return; }
    cu.left.splice(i, 1);
    // the food goes on the table in front of them (side by side if there's more)
    const t = cu.seat.table.object.position;
    const top = (ITEMS[cu.seat.table.id].top || 0.72) + 0.04;   // low sofa tables too
    const tablePos = new THREE.Vector3(t.x, top, t.z);
    const spot = tablePos.lerp(cu.model.position.clone().setY(top), 0.3);
    const n = cu.got.length;
    const side = n === 0 ? 0 : (n === 1 ? -0.2 : 0.2);
    spot.x += Math.cos(cu.seat.faceY) * side;
    spot.z -= Math.sin(cu.seat.faceY) * side;
    sprite.position.copy(spot);
    sprite.rotation.y = cu.seat.faceY + Math.PI;
    sprite.scale.setScalar(1.1);
    cu.got.push(sprite);
    if (!cu.platePos) cu.platePos = sprite.position.clone();
    cu.claimed = null;
    sfx('cat');
    if (cu.left.length === 0) {   // everything's here: time to eat!
      cu.state = 'eating';
      cu.t = EAT_TIME;
    }
  }

  function clearPlate(k) {
    const plate = dirty.get(k);
    if (!plate) return;
    scene.remove(plate);
    dirty.delete(k);
    sfx('pop');
  }

  // ---------- staff cats ----------
  function refreshStaff() {
    const hires = [
      ...Object.keys(STAFF).filter((r) => builder.bought.has(r)).map((r) => ({ id: r, spec: STAFF[r], coat: STAFF[r].coat, home: STAFF[r].home })),
      ...builder.extraStaff.map((x) => ({ id: x.id, spec: EXTRA_JOBS[x.job] || EXTRA_JOBS.waiter, coat: x.coat, home: x.home })),
    ];
    // staff that aren't hired anymore (the Undo button) go home for good
    for (const st of [...staff]) {
      if (st.role === 'mochi' || hires.some((h) => h.id === st.role)) continue;
      release(st.job);
      if (st.carrying) scene.remove(st.carrying);
      scene.remove(st.model);
      staff.splice(staff.indexOf(st), 1);
    }
    for (const h of hires) {
      const role = h.id;
      if (staff.some((st) => st.role === role)) continue;
      const model = buildCat(h.coat);
      dressStaff(model, h.spec.outfit);
      model.scale.setScalar(1.15);
      const home = builder.cellCentre(...h.home);
      model.position.copy(home);
      model.rotation.y = Math.PI;
      scene.add(model);
      staff.push({ role, spec: h.spec, coat: h.coat, model, home, job: null, path: [], carrying: null, think: 0 });
    }
  }

  // a path to a free square next to any of these squares
  // Tries the 4 sides first; if all are blocked (like a fridge in a corner
  // between an oven and a cake case) it tries the corners too.
  function pathNextTo(from, cells) {
    return pathNextToDirs(from, cells, [[0, 1], [0, -1], [1, 0], [-1, 0]])
      || pathNextToDirs(from, cells, [[1, 1], [1, -1], [-1, 1], [-1, -1]]);
  }
  function pathNextToDirs(from, cells, dirs) {
    let best = null;
    const tried = new Set();
    for (const [cx, cz] of cells) {
      for (const [dx, dz] of dirs) {
        const nx = cx + dx, nz = cz + dz, k = nx + ',' + nz;
        if (tried.has(k) || nx < 0 || nz < 0 || nx >= ROOM.width || nz >= ROOM.depth || builder.isSolid(nx, nz)) continue;
        tried.add(k);
        const p = builder.findPath(from.x, from.z, nx, nz);
        if (p && (!best || p.length < best.length)) best = p;
      }
    }
    return best;
  }
  function cellsOfEntry(entry) {
    const item = ITEMS[entry.id];
    const f = entry.rot % 2 ? { w: item.d, d: item.w } : { w: item.w, d: item.d };
    const out = [];
    for (let x = entry.cx; x < entry.cx + f.w; x++) for (let z = entry.cz; z < entry.cz + f.d; z++) out.push([x, z]);
    return out;
  }

  // Mochi (job 'any') does every job: serving first, then plates, then cooking
  function findJob(st) {
    if (st.spec.job === 'any') {
      for (const job of ['serve', 'order', 'clean', 'cook']) {
        const found = findJobOfKind(st, job);
        if (found) return found;
      }
      return null;
    }
    if (st.spec.job === 'serve') return findJobOfKind(st, 'serve') || findJobOfKind(st, 'order');
    return findJobOfKind(st, st.spec.job);
  }

  function findJobOfKind(st, job) {
    if (job === 'cook') {
      for (const [entry, station] of stations) {
        if (station.cooking || station.ready || station.claimed) continue;
        const kind = ITEMS[entry.id].kind;
        if (st.spec.kinds && !st.spec.kinds.includes(kind)) continue;
        const food = Object.keys(MENU).find((f) => MENU[f].station === kind && stillNeeded(f) > 0);
        if (!food) continue;
        const path = pathNextTo(st.model.position, cellsOfEntry(entry));
        if (!path) continue;
        station.claimed = st;
        return { type: 'cook', entry, station, path };
      }
    } else if (job === 'serve') {
      for (const cu of customers) {
        if (cu.state !== 'waiting' || cu.claimed) continue;
        for (const [entry, station] of stations) {
          if (!station.ready || !cu.left.includes(station.ready) || station.claimed) continue;
          // don't bring more of this food than the customer still needs
          const onTheWay = staff.filter((o) => o.job && o.job.customer === cu && o.job.food === station.ready).length;
          if (cu.left.filter((f) => f === station.ready).length <= onTheWay) continue;
          const path = pathNextTo(st.model.position, cellsOfEntry(entry));
          if (!path) continue;
          station.claimed = st;
          cu.claimed = st;
          return { type: 'fetch', entry, station, customer: cu, food: station.ready, path };
        }
      }
    } else if (job === 'order') {
      for (const cu of customers) {
        if (cu.state !== 'hand' || cu.claimed) continue;
        const path = pathNextTo(st.model.position, [builder.cellOf(cu.seat.x, cu.seat.z)]);
        if (!path) continue;
        cu.claimed = st;
        return { type: 'order', customer: cu, path };
      }
    } else if (job === 'clean') {
      for (const [k, plate] of dirty) {
        if (plate.userData.claimed) continue;
        const path = pathNextTo(st.model.position, [builder.cellOf(plate.position.x, plate.position.z)]);
        if (!path) continue;
        plate.userData.claimed = st;
        return { type: 'clean', key: k, plate, path };
      }
    }
    return null;
  }

  function release(job) {
    if (!job) return;
    if (job.station && job.station.claimed) job.station.claimed = null;
    if (job.customer && job.customer.claimed) job.customer.claimed = null;
    if (job.plate) job.plate.userData.claimed = null;
  }

  function arrive(st) {
    const job = st.job;
    if (job.type === 'cook') {
      const station = job.station;
      const kind = ITEMS[job.entry.id].kind;
      const food = Object.keys(MENU).find((f) => MENU[f].station === kind && stillNeeded(f) > 0);
      if (stations.get(job.entry) === station && !station.cooking && !station.ready && food) {
        station.cooking = food; station.t = 0; sfx('tick');
      }
      release(job);
      st.job = null;
    } else if (job.type === 'fetch') {
      const cu = job.customer;
      if (job.station.ready === job.food && cu.state === 'waiting' && cu.left.includes(job.food) && customers.includes(cu)) {
        st.carrying = job.station.readyIcon;
        job.station.ready = null;
        job.station.readyIcon = null;
        job.station.claimed = null;
        job.type = 'deliver';
        job.path = pathNextTo(st.model.position, [builder.cellOf(cu.seat.x, cu.seat.z)]) || [];
        sfx('pop');
      } else { release(job); st.job = null; }
    } else if (job.type === 'deliver') {
      const cu = job.customer;
      if (cu.state === 'waiting' && customers.includes(cu)) serve(cu, job.food, st.carrying);
      else scene.remove(st.carrying);
      st.carrying = null;
      release(job);
      st.job = null;
    } else if (job.type === 'order') {
      const cu = job.customer;
      if (customers.includes(cu)) takeOrder(cu);
      release(job);
      st.job = null;
    } else if (job.type === 'clean') {
      clearPlate(job.key);
      st.job = null;
    }
  }

  // Free squares around Mee, nearest first. Each waiting cat gets its own one,
  // so they make a little crowd around her instead of piling up.
  let gatherCells = [], gatherAt = '';
  function gatherSpot(st) {
    const [mx, mz] = builder.cellOf(mee.position.x, mee.position.z);
    if (gatherAt !== mx + ',' + mz) {
      gatherAt = mx + ',' + mz;
      gatherCells = [];
      for (let cx = 0; cx < ROOM.width; cx++) for (let cz = 0; cz < ROOM.depth; cz++) {
        if ((cx === mx && cz === mz) || builder.isSolid(cx, cz)) continue;
        const c = builder.cellCentre(cx, cz);
        const d = Math.hypot(c.x - mee.position.x, c.z - mee.position.z);
        if (d < 0.8) continue;   // not right on top of Mee
        gatherCells.push([cx, cz, d]);
      }
      gatherCells.sort((a, b) => a[2] - b[2]);
    }
    const waiting = staff.filter((o) => !o.job);
    // Mochi always gets the closest square
    waiting.sort((a, b) => (b.role === 'mochi') - (a.role === 'mochi'));
    const i = waiting.indexOf(st);
    return gatherCells[i] || null;
  }

  function updateStaff(dt) {
    const door = places && builder.cellCentre(...places.STAFF_DOOR_CELL);
    for (const st of staff) {
      if (st.resting) {
        // resting in the Staff Room: every now and then, check for a job
        st.think -= dt;
        if (st.think <= 0) {
          st.think = 0.5;
          const restAt = st.model.position.clone();
          st.model.position.copy(door);          // look for work from the staff door
          st.job = findJob(st);
          if (st.job) { places.leaveStaffRoom(st, door); sfx('cat'); }
          else st.model.position.copy(restAt);
        }
        if (st.resting) { places.restAnimate(st, dt); continue; }
      }
      if (!st.job) {
        st.think -= dt;
        if (st.think <= 0) {
          st.think = 0.4;
          st.job = findJob(st);
          const atDoor = door && Math.hypot(st.model.position.x - door.x, st.model.position.z - door.z) < 0.15;
          if (!st.job && atDoor) { places.enterStaffRoom(st); st.path = []; continue; }
          let toDoor = null;
          if (!st.job && door) {
            // nothing to do: go and rest in the Staff Room until customers need something
            const end = st.path.length ? st.path[st.path.length - 1] : null;
            toDoor = end && Math.hypot(end.x - door.x, end.z - door.z) < 0.1 ? st.path
              : builder.findPath(st.model.position.x, st.model.position.z, ...places.STAFF_DOOR_CELL);
            if (toDoor) st.path = toDoor.length ? toDoor : [door.clone()];
          }
          if (!st.job && !toDoor) {
            // can't get to the staff door: wait around Mee instead
            const spot = gatherSpot(st);
            if (spot) {
              const end = st.path.length ? st.path[st.path.length - 1] : st.model.position;
              const [ecx, ecz] = builder.cellOf(end.x, end.z);
              if (ecx !== spot[0] || ecz !== spot[1]) {
                st.path = builder.findPath(st.model.position.x, st.model.position.z, spot[0], spot[1]) || [];
              }
            }
          }
        }
      }
      const path = st.job ? st.job.path : st.path;
      let walking = false;
      if (path.length) {
        walking = true;
        const target = path[0];
        const to = target.clone().sub(st.model.position);
        to.y = 0;
        const d = to.length(), step = STAFF_SPEED * dt;
        if (d <= step) { st.model.position.x = target.x; st.model.position.z = target.z; path.shift(); }
        else { st.model.position.addScaledVector(to.normalize(), step); st.model.rotation.y = Math.atan2(to.x, to.z); }
      } else if (st.job) arrive(st);
      if (!walking && !st.job) {   // waiting: look at Mee
        const want = Math.atan2(mee.position.x - st.model.position.x, mee.position.z - st.model.position.z);
        let diff = want - st.model.rotation.y;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        st.model.rotation.y += diff * Math.min(1, dt * 5);
      }
      animateCat(st.model, walking, dt);
      if (st.carrying) {
        // staff cats carry food on their heads
        st.carrying.position.set(st.model.position.x, 1.2, st.model.position.z + 0.02);
        st.carrying.rotation.y = st.model.rotation.y;
        st.carrying.scale.setScalar(1.1);
      }
    }
  }

  function update(dt) {
    if (game.building) return;
    nextArrival -= dt;
    if (nextArrival <= 0) {
      nextArrival = rand(ARRIVE_GAP[0], ARRIVE_GAP[1]);
      spawn();
    }
    for (const cu of [...customers]) updateCustomer(cu, dt);
    updateStations(dt);
    updateStaff(dt);
    updateCarrying();
    updateBoard();
    for (const p of [...popups]) {
      p.userData.life -= dt;
      p.position.y += dt * 0.8;
      p.material.opacity = Math.min(1, p.userData.life * 1.5);
      if (p.userData.life <= 0) { scene.remove(p); popups.splice(popups.indexOf(p), 1); }
    }
  }

  // Mochi joins the team: she does every job, and follows Mee when there's nothing to do
  function addHelper(model) {
    staff.push({ role: 'mochi', spec: { job: 'any' }, follow: true, model, home: model.position.clone(), job: null, path: [], carrying: null, think: 0 });
  }

  return { update, refreshFurniture, addHelper, customers, stations, carried, staff, dirty, clearPlate, get seats() { return seats; }, spawn };
}
