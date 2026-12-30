// Build mode: buy furniture, place it, turn it, move it, sell it,
// and pick floor and wall colours. The floor is a grid of 1 metre squares.

import * as THREE from 'three';
import { CATALOG, ITEMS, footprint } from './furniture.js';
import { ROOM, SIZES, FLOOR_STYLES, WALL_STYLES, setFloorStyle, setWallStyle, setRoomDepth } from './room.js';
import { sfx } from './audio.js';

const SAVE_KEY = 'mees-restaurant-v2';   // v2: the restaurant with buy buttons
export const START_COINS = 500;

// squares furniture can't go on: by the door (customers come in there)
// and Mochi's cushion
const RESERVED = new Set(['0,6', '0,7', '0,8', '2,1', '0,1']);   // doors, Mochi's cushion, staff door

// what a brand new restaurant has in it
// (the rest you buy with the buttons on the floor, see buttons.js)
const STARTER = [
  { id: 'counter', cx: 8, cz: 0, rot: 0 },
  { id: 'oven', cx: 10, cz: 0, rot: 0 },
  { id: 'round-table', cx: 4, cz: 5, rot: 0 },
  { id: 'chair', cx: 4, cz: 4, rot: 0 },
  { id: 'chair', cx: 4, cz: 6, rot: 2 },
  { id: 'plant', cx: 0, cz: 0, rot: 0 },
];

// see-through green or red copies of furniture while you are placing it
const GHOST_OK = new THREE.MeshBasicMaterial({ color: '#5fd38a', transparent: true, opacity: 0.55, depthWrite: false, depthTest: false });
const GHOST_BAD = new THREE.MeshBasicMaterial({ color: '#ff5f6e', transparent: true, opacity: 0.55, depthWrite: false, depthTest: false });

export function createBuilder({ scene, camera, renderer, room, game, mee, onCoins, onChange = () => {} }) {
  const placed = [];          // { id, cx, cz, rot, object }
  let solid = new Map();      // "cx,cz" -> placed entry (rugs are not solid)
  let rugs = new Map();
  const undoStack = [];       // how things were before each purchase / sale / move (Undo button)
  let held = null;            // { item, rot, moving: entry or null, ghost, cx, cz, ok }
  let tab = 'Furniture';
  const style = { floor: 'strawberry', wall: 'pink' };
  const bought = new Set();   // floor buttons already used
  const growing = [];         // furniture popping up after a button
  let keepClear = new Set();  // squares under floor buttons (set by buttons.js)
  const extraStaff = [];      // staff hired with the 'hire another' buttons: { id, job, coat, home }

  // ---------- grid helpers ----------
  const key = (cx, cz) => cx + ',' + cz;
  function cellsOf(item, cx, cz, rot) {
    const f = footprint(item, rot);
    const out = [];
    for (let x = cx; x < cx + f.w; x++) for (let z = cz; z < cz + f.d; z++) out.push(key(x, z));
    return out;
  }
  function centre(item, cx, cz, rot) {
    const f = footprint(item, rot);
    return new THREE.Vector3(ROOM.x0 + cx + f.w / 2, 0, ROOM.z0 + cz + f.d / 2);
  }
  function layerFor(item) { return item.kind === 'rug' ? rugs : solid; }
  function fits(item, cx, cz, rot) {
    const f = footprint(item, rot);
    if (cx < 0 || cz < 0 || cx + f.w > ROOM.width || cz + f.d > ROOM.depth) return false;
    const layer = layerFor(item);
    return cellsOf(item, cx, cz, rot).every((k) => !layer.has(k) && (item.kind === 'rug' || !RESERVED.has(k)));
  }
  function addToGrid(entry) {
    for (const k of cellsOf(ITEMS[entry.id], entry.cx, entry.cz, entry.rot)) layerFor(ITEMS[entry.id]).set(k, entry);
  }
  function removeFromGrid(entry) {
    const layer = layerFor(ITEMS[entry.id]);
    for (const k of cellsOf(ITEMS[entry.id], entry.cx, entry.cz, entry.rot)) if (layer.get(k) === entry) layer.delete(k);
  }

  // Is the point (x, z) inside furniture? Mee uses this so she can't walk through it.
  function blockedAt(x, z, r = 0.22) {
    for (const [dx, dz] of [[-r, -r], [r, -r], [-r, r], [r, r]]) {
      const cx = Math.floor(x + dx - ROOM.x0), cz = Math.floor(z + dz - ROOM.z0);
      if (solid.has(key(cx, cz))) return true;
    }
    return false;
  }

  // ---------- finding a way around furniture ----------
  // Breadth-first search over the floor squares. Returns the squares' centres
  // from (but not including) the start square to the goal square, or null.
  // The goal square may hold furniture (a customer walking to a chair).
  function findPath(fromX, fromZ, goalCx, goalCz) {
    const sx = Math.max(0, Math.min(ROOM.width - 1, Math.floor(fromX - ROOM.x0)));
    const sz = Math.max(0, Math.min(ROOM.depth - 1, Math.floor(fromZ - ROOM.z0)));
    const goal = key(goalCx, goalCz);
    const free = (x, z) => x >= 0 && z >= 0 && x < ROOM.width && z < ROOM.depth && (!solid.has(key(x, z)) || key(x, z) === goal);
    const came = new Map([[key(sx, sz), null]]);
    const queue = [[sx, sz]];
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    while (queue.length) {
      const [x, z] = queue.shift();
      if (key(x, z) === goal) {
        const path = [];
        let k = goal;
        while (k && k !== key(sx, sz)) {
          const [px, pz] = k.split(',').map(Number);
          path.unshift(new THREE.Vector3(ROOM.x0 + px + 0.5, 0, ROOM.z0 + pz + 0.5));
          k = came.get(k);
        }
        return path;
      }
      for (const [dx, dz] of dirs) {
        const nx = x + dx, nz = z + dz;
        if (came.has(key(nx, nz)) || !free(nx, nz)) continue;
        // no cutting corners past furniture
        if (dx && dz && (!free(x + dx, z) || !free(x, z + dz))) continue;
        came.set(key(nx, nz), key(x, z));
        queue.push([nx, nz]);
      }
    }
    return null;
  }

  // ---------- placing things in the world ----------
  function setTransform(object, item, cx, cz, rot) {
    object.position.copy(centre(item, cx, cz, rot));
    object.rotation.y = -rot * Math.PI / 2;
  }
  function place(id, cx, cz, rot) {
    const item = ITEMS[id];
    const object = item.build();
    setTransform(object, item, cx, cz, rot);
    const entry = { id, cx, cz, rot, object };
    object.userData.placed = entry;
    scene.add(object);
    placed.push(entry);
    addToGrid(entry);
    return entry;
  }
  function removeEntry(entry) {
    removeFromGrid(entry);
    scene.remove(entry.object);
    placed.splice(placed.indexOf(entry), 1);
  }

  // if furniture lands on Mee, she hops to the nearest free square
  // the room is as big as the number of "Bigger restaurant" buttons bought
  function fitRoom() {
    let n = 0;
    while (bought.has('expand-' + (n + 1))) n++;
    return setRoomDepth(room, SIZES[Math.min(n, SIZES.length - 1)]);
  }

  function nudgeMee() {
    if (!blockedAt(mee.position.x, mee.position.z, 0.15)) return;
    let best = null, bestD = Infinity;
    for (let cx = 0; cx < ROOM.width; cx++) for (let cz = 0; cz < ROOM.depth; cz++) {
      if (solid.has(key(cx, cz))) continue;
      const x = ROOM.x0 + cx + 0.5, z = ROOM.z0 + cz + 0.5;
      const d = (x - mee.position.x) ** 2 + (z - mee.position.z) ** 2;
      if (d < bestD) { bestD = d; best = [x, z]; }
    }
    if (best) { mee.position.x = best[0]; mee.position.z = best[1]; game.target = null; }
  }

  // ---------- saving ----------
  function save(quiet = false) {
    // the action that was just remembered is done: note what it cost
    const last = undoStack[undoStack.length - 1];
    if (last && last.after == null) last.after = game.coins;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        coins: game.coins,
        floor: style.floor,
        wall: style.wall,
        furniture: placed.map(({ id, cx, cz, rot }) => ({ id, cx, cz, rot })),
        bought: [...bought],
        extraStaff,
      }));
    } catch (e) { /* saving is a bonus: never stop the game for it */ }
    if (!quiet) onChange();
  }
  function load() {
    let data = null;
    try { data = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { data = null; }
    if (!data || !Array.isArray(data.furniture)) data = { coins: START_COINS, floor: 'strawberry', wall: 'pink', furniture: STARTER };
    applyData(data);
  }

  // ---------- undo ----------
  // Before every purchase, sale, move or colour change we remember how the
  // restaurant was. Undo puts it back, coins included (so it's a refund).
  let pendingUndo = null;   // remembered when you pick something up to move or sell
  function snapshot() {
    return JSON.parse(JSON.stringify({
      coins: game.coins, floor: style.floor, wall: style.wall,
      furniture: placed.map(({ id, cx, cz, rot }) => ({ id, cx, cz, rot })),
      bought: [...bought], extraStaff,
    }));
  }
  function remember(snap = snapshot()) {
    undoStack.push(snap);
    if (undoStack.length > 40) undoStack.shift();
    updateUndoButton();
  }
  function undo() {
    if (held) cancel();
    const snap = undoStack.pop();
    if (!snap) { sfx('nope'); return; }
    // give back just what that action cost; coins earned since then are kept
    const cost = snap.after == null ? 0 : snap.coins - snap.after;
    const coinsNow = game.coins;
    for (const e of [...placed]) removeEntry(e);
    solid = new Map(); rugs = new Map();
    applyData(snap);
    game.coins = coinsNow + cost;
    onCoins();
    save();
    sfx('buy');
    updateUndoButton();
    refreshPanel();
  }
  function updateUndoButton() { /* the Undo button became the Remove button */ }

  // ---------- Remove: tap furniture to take it away and get its coins back ----------
  function entryUnder(e) {
    rayFrom(e);
    const hits = raycaster.intersectObjects(placed.map((en) => en.object), true);
    for (const h of hits) {
      let o = h.object;
      while (o && !o.userData.placed) o = o.parent;
      if (o) return o.userData.placed;
    }
    const p = floorPoint(e);
    if (!p) return null;
    const k = key(Math.floor(p.x - ROOM.x0), Math.floor(p.z - ROOM.z0));
    return solid.get(k) || rugs.get(k) || null;
  }
  function removeClick(e) {
    const entry = entryUnder(e);
    if (!entry) { sfx('nope'); return null; }
    remember();
    const price = ITEMS[entry.id].price;
    removeEntry(entry);
    game.coins += price;
    sfx('buy');
    onCoins();
    save();
    return { entry, price };
  }

  function applyData(data) {
    game.coins = Number.isFinite(data.coins) ? data.coins : START_COINS;
    style.floor = FLOOR_STYLES[data.floor] ? data.floor : 'strawberry';
    style.wall = WALL_STYLES[data.wall] ? data.wall : 'pink';
    bought.clear();
    for (const b of data.bought || []) bought.add(b);
    fitRoom();
    extraStaff.length = 0;
    if (Array.isArray(data.extraStaff)) extraStaff.push(...data.extraStaff);
    setFloorStyle(room, style.floor);
    setWallStyle(room, style.wall);
    for (const f of data.furniture) {
      const item = ITEMS[f.id];
      if (item && fits(item, f.cx, f.cz, f.rot % 4)) place(f.id, f.cx, f.cz, f.rot % 4);
    }
    nudgeMee();
    onCoins();
    onChange();
  }

  // ---------- holding something ----------
  function makeGhost(item) {
    const ghost = item.build();
    ghost.traverse((o) => { if (o.isMesh) { o.material = GHOST_OK; o.castShadow = false; o.receiveShadow = false; o.renderOrder = 5; } });
    ghost.visible = false;
    scene.add(ghost);
    return ghost;
  }
  function paintGhost(ok) {
    held.ok = ok;
    held.ghost.traverse((o) => { if (o.isMesh) o.material = ok ? GHOST_OK : GHOST_BAD; });
  }
  function hold(item, rot = 0, moving = null) {
    dropHeld();
    held = { item, rot, moving, ghost: makeGhost(item), cx: -1, cz: -1, ok: false };
    if (lastPoint) aimAt(lastPoint);
    refreshPanel();
  }
  function dropHeld() {
    if (!held) return;
    scene.remove(held.ghost);
    held = null;
    refreshPanel();
  }
  function aimAt(point) {
    if (!held) return;
    const f = footprint(held.item, held.rot);
    const cx = Math.max(0, Math.min(ROOM.width - f.w, Math.round(point.x - ROOM.x0 - f.w / 2)));
    const cz = Math.max(0, Math.min(ROOM.depth - f.d, Math.round(point.z - ROOM.z0 - f.d / 2)));
    held.cx = cx; held.cz = cz;
    setTransform(held.ghost, held.item, cx, cz, held.rot);
    held.ghost.position.y = 0.02;
    held.ghost.visible = true;
    const affordable = held.moving || game.coins >= held.item.price;
    // furniture can't cover a floor button (rugs can't either)
    const onButton = cellsOf(held.item, cx, cz, held.rot).some((k) => keepClear.has(k));
    paintGhost(fits(held.item, cx, cz, held.rot) && affordable && !onButton);
  }

  function turn() {
    if (!held) return;
    held.rot = (held.rot + 1) % 4;
    sfx('tick');
    if (lastPoint) aimAt(lastPoint);
  }
  function cancel() {
    if (!held) return false;
    if (held.moving) {
      const m = held.moving;
      m.object.visible = true;
      addToGrid(m);
    }
    dropHeld();
    sfx('tick');
    return true;
  }
  function sellHeld() {
    if (!held || !held.moving) return;
    remember(pendingUndo || snapshot());
    pendingUndo = null;
    const m = held.moving;
    game.coins += ITEMS[m.id].price;
    scene.remove(m.object);
    placed.splice(placed.indexOf(m), 1);
    dropHeld();
    sfx('buy');
    onCoins();
    save();
  }
  function putDown() {
    if (!held) return;
    if (!held.ok) { sfx('nope'); return; }
    const { item, cx, cz, rot, moving } = held;
    if (moving) remember(pendingUndo || snapshot());
    else remember();
    pendingUndo = null;
    if (moving) {
      moving.cx = cx; moving.cz = cz; moving.rot = rot;
      setTransform(moving.object, item, cx, cz, rot);
      moving.object.visible = true;
      addToGrid(moving);
      dropHeld();
      sfx('pop');
    } else {
      game.coins -= item.price;
      place(item.id, cx, cz, rot);
      sfx('buy');
      onCoins();
      aimAt(lastPoint);   // keep holding the same thing so you can place another one
      refreshPanel();
    }
    nudgeMee();
    save();
  }
  function pickUp(entry) {
    pendingUndo = snapshot();
    removeFromGrid(entry);
    entry.object.visible = false;
    hold(ITEMS[entry.id], entry.rot, entry);
    sfx('pop');
  }

  // ---------- pointer ----------
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let lastPoint = null;
  function rayFrom(e) {
    pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
  }
  function floorPoint(e) {
    rayFrom(e);
    const hit = raycaster.intersectObject(room.floor)[0];
    return hit ? hit.point : null;
  }
  function hover(e) {
    const p = floorPoint(e);
    if (p) { lastPoint = p.clone(); aimAt(lastPoint); }
  }
  function click(e) {
    const p = floorPoint(e);
    if (p) lastPoint = p.clone();
    if (held) { if (p) { aimAt(lastPoint); putDown(); } return; }
    // nothing held: pick up the furniture you clicked
    rayFrom(e);
    const hits = raycaster.intersectObjects(placed.map((en) => en.object), true);
    for (const h of hits) {
      let o = h.object;
      while (o && !o.userData.placed) o = o.parent;
      if (o) { pickUp(o.userData.placed); return; }
    }
    if (p) {
      const k = key(Math.floor(p.x - ROOM.x0), Math.floor(p.z - ROOM.z0));
      const entry = solid.get(k) || rugs.get(k);
      if (entry) pickUp(entry);
    }
  }

  // ---------- the build panel ----------
  const panel = document.getElementById('build-panel');
  const tabsEl = panel.querySelector('.tabs');
  const shelf = panel.querySelector('.shelf');
  const holdBar = document.getElementById('hold-bar');

  for (const name of ['Furniture', 'Floor', 'Walls']) {
    const b = document.createElement('button');
    b.textContent = name;
    b.dataset.tab = name;
    b.addEventListener('click', () => { tab = name; sfx('tick'); refreshPanel(); });
    tabsEl.appendChild(b);
  }

  function card(label, sub, onClick, opts = {}) {
    const b = document.createElement('button');
    b.className = 'item' + (opts.selected ? ' selected' : '') + (opts.poor ? ' poor' : '');
    b.innerHTML = `<span class="icon">${opts.icon || ''}</span><span class="name">${label}</span><span class="price">${sub}</span>`;
    if (opts.swatch) b.querySelector('.icon').style.background = `linear-gradient(135deg, ${opts.swatch[0]} 50%, ${opts.swatch[1]} 50%)`;
    b.addEventListener('click', onClick);
    return b;
  }

  function refreshPanel() {
    for (const b of tabsEl.children) b.classList.toggle('on', b.dataset.tab === tab);
    shelf.innerHTML = '';
    if (tab === 'Furniture') {
      for (const item of CATALOG) {
        shelf.appendChild(card(item.name, `🪙 ${item.price}`, () => {
          if (game.coins < item.price) { sfx('nope'); return; }
          sfx('tick');
          hold(item);
        }, { icon: item.icon, poor: game.coins < item.price, selected: held && !held.moving && held.item === item }));
      }
    } else if (tab === 'Floor') {
      for (const [name, colors] of Object.entries(FLOOR_STYLES)) {
        shelf.appendChild(card(name, 'free', () => {
          remember(); style.floor = name; setFloorStyle(room, name); sfx('pop'); save(); refreshPanel();
        }, { swatch: colors, selected: style.floor === name }));
      }
    } else {
      for (const [name, colors] of Object.entries(WALL_STYLES)) {
        shelf.appendChild(card(name, 'free', () => {
          remember(); style.wall = name; setWallStyle(room, name); sfx('pop'); save(); refreshPanel();
        }, { swatch: colors, selected: style.wall === name }));
      }
    }
    // the bar that shows what you are holding
    holdBar.hidden = !held;
    if (held) {
      holdBar.querySelector('.what').textContent = (held.moving ? 'Moving: ' : 'Placing: ') + held.item.icon + ' ' + held.item.name;
      const sell = holdBar.querySelector('.sell');
      sell.hidden = !held.moving;
      sell.textContent = `💰 Sell for ${held.item.price}`;
    }
  }
  holdBar.querySelector('.turn').addEventListener('click', turn);
  holdBar.querySelector('.sell').addEventListener('click', sellHeld);
  holdBar.querySelector('.cancel').addEventListener('click', cancel);

  // ---------- turning build mode on and off ----------
  function setBuilding(on) {
    game.building = on;
    if (!on) cancel();
    panel.hidden = !on;
    document.getElementById('help').hidden = on;
    document.getElementById('build-button').classList.toggle('on', on);
    document.getElementById('build-button').textContent = on ? '✔ Done' : '🔨 Build';
    if (on) refreshPanel();
    sfx('pop');
  }
  document.getElementById('build-button').addEventListener('click', () => setBuilding(!game.building));

  load();

  return {
    blockedAt, hover, click, turn, cancel, setBuilding, refreshPanel, save,
    get held() { return held; },
    isSolid: (cx, cz) => solid.has(key(cx, cz)),
    solidAt: (cx, cz) => solid.get(key(cx, cz)),
    cellOf: (x, z) => [Math.floor(x - ROOM.x0), Math.floor(z - ROOM.z0)],
    cellCentre: (cx, cz) => new THREE.Vector3(ROOM.x0 + cx + 0.5, 0, ROOM.z0 + cz + 0.5),
    findPath,
    bought,
    extraStaff,
    // hire one more staff cat: it waits on a random free square
    hireExtra(job, coat, before) {
      remember(before);
      const free = [];
      for (let cx = 1; cx < ROOM.width; cx++) for (let cz = 2; cz < ROOM.depth; cz++) {
        if (!solid.has(key(cx, cz)) && !RESERVED.has(key(cx, cz))) free.push([cx, cz]);
      }
      const home = free.length ? free[Math.floor(Math.random() * free.length)] : [6, 6];
      extraStaff.push({ id: 'x' + Date.now() + Math.floor(Math.random() * 1000), job, coat, home });
      onCoins();
      save();
    },
    // for the floor buttons: can these pieces go there, and put them there
    setKeepClear(cells) { keepClear = cells; },
    pieceCells: (p) => cellsOf(ITEMS[p.id], p.cx, p.cz, p.rot),
    // furniture (on the same layer) standing on any of these squares
    blockersOf(pieces, spot) {
      const found = new Set();
      for (const p of pieces) {
        const layer = layerFor(ITEMS[p.id]);
        for (const k of cellsOf(ITEMS[p.id], p.cx, p.cz, p.rot)) if (layer.has(k)) found.add(layer.get(k));
      }
      if (spot && solid.has(key(spot.cx, spot.cz))) found.add(solid.get(key(spot.cx, spot.cz)));
      return [...found];
    },
    // Move a piece of furniture out of the way of the buttons, to the nearest
    // free place (trying all 4 turns). If there's no room at all, it is sold for
    // what it cost, so nothing is lost.
    moveAway(entry, avoid) {
      const item = ITEMS[entry.id];
      removeFromGrid(entry);
      const from = centre(item, entry.cx, entry.cz, entry.rot);
      // don't park it right in front of a kitchen station (the cats need to reach it)
      const front = new Set();
      for (const other of placed) {
        if (other === entry || ['seat', 'table', 'decor', 'rug'].includes(ITEMS[other.id].kind)) continue;
        for (const k of cellsOf(ITEMS[other.id], other.cx, other.cz, other.rot)) {
          const [x, z] = k.split(',').map(Number);
          for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) front.add(key(x + dx, z + dz));
        }
      }
      let best = null;
      for (const rot of [entry.rot, (entry.rot + 1) % 4, (entry.rot + 2) % 4, (entry.rot + 3) % 4]) {
        for (let cx = 0; cx < ROOM.width; cx++) for (let cz = 0; cz < ROOM.depth; cz++) {
          if (!fits(item, cx, cz, rot)) continue;
          if (cellsOf(item, cx, cz, rot).some((k) => avoid.has(k) || front.has(k))) continue;
          const d = centre(item, cx, cz, rot).distanceTo(from) + (rot === entry.rot ? 0 : 0.5);
          if (!best || d < best.d) best = { cx, cz, rot, d };
        }
      }
      if (best) {
        entry.cx = best.cx; entry.cz = best.cz; entry.rot = best.rot;
        setTransform(entry.object, item, best.cx, best.cz, best.rot);
        addToGrid(entry);
        entry.object.scale.setScalar(0.01);
        growing.push({ object: entry.object, t: 0 });   // pops into its new place
        nudgeMee();
      } else {
        scene.remove(entry.object);
        placed.splice(placed.indexOf(entry), 1);
        game.coins += item.price;
        onCoins();
      }
      return !!best;
    },
    piecesFit(pieces) {
      return pieces.every((p) => ITEMS[p.id] && fits(ITEMS[p.id], p.cx, p.cz, p.rot));
    },
    remember,
    snapshot,
    removeClick,
    undo,
    buyPieces(buttonId, pieces, before) {
      if (before) remember(before);
      const entries = pieces.map((p) => place(p.id, p.cx, p.cz, p.rot));
      for (const e of entries) e.object.scale.setScalar(0.01);   // they grow in (see grow())
      growing.push(...entries.map((e) => ({ object: e.object, t: 0 })));
      bought.add(buttonId);
      if (fitRoom()) { sfx('star'); onChange(); }   // the restaurant grew!
      nudgeMee();
      onCoins();
      save();
    },
    grow(dt) {
      for (const g of growing) {
        g.t = Math.min(1, g.t + dt * 2.5);
        const k = g.t < 1 ? 1 + Math.sin(g.t * Math.PI) * 0.25 - (1 - g.t) : 1;   // pop up with a little bounce
        g.object.scale.setScalar(Math.max(0.01, k));
      }
      for (let i = growing.length - 1; i >= 0; i--) if (growing[i].t >= 1) growing.splice(i, 1);
    },
    placed,
    // used by tests
    reset() {
      for (const e of [...placed]) removeEntry(e);
      try { localStorage.removeItem(SAVE_KEY); } catch (err) { /* ignore */ }
      solid = new Map(); rugs = new Map();
      load();
    },
  };
}
