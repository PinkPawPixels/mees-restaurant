// Mee's Wardrobe: the same outfits as in Mee's Maze.
// Outfits bought in Mee's Maze are already in the wardrobe here, and so are the
// outfits designed in the Maze's Design Studio. Rainbow Magic, Golden Star and
// Snow Princess are the most special outfits, and cost the most.

import * as THREE from 'three';
import { dressMee, dressCat, CAT_HATS, CAT_NECKS, CAT_CLOTHES, CAT_HAIR, MEE_HAIR, HAIR_COLORS, MEE_HATS, BAGS, GLASSES, NECKLACES, DRESS_STYLES, DRESS_PATTERNS, buildMee, buildCat, spinExtras } from './characters.js';
import { sfx } from './audio.js';

const SAVE_KEY = 'mees-restaurant-wardrobe';
const MAZE_KEY = 'mee-save-v1';

const hsl = (h, s, l) => `hsl(${h}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
function fromHue(h, darker) {
  return darker
    ? { main: hsl(h, 0.55, 0.38), light: hsl(h, 0.6, 0.6), dark: hsl(h, 0.6, 0.25) }
    : { main: hsl(h, 0.85, 0.66), light: hsl(h, 0.9, 0.82), dark: hsl(h, 0.75, 0.5) };
}

// the same list (names, prices) as src/art/outfits.js in Mee's Maze
export const OUTFITS = [
  { id: 'pink', name: 'Pretty Pink', price: 0, main: '#ff5fa2', light: '#ffa3cb', dark: '#d93a7f' },
  { id: 'sky', name: 'Sky Blue', price: 150, ...fromHue(205) },
  { id: 'mint', name: 'Minty Fresh', price: 200, ...fromHue(155) },
  { id: 'lemon', name: 'Lemon Drop', price: 250, ...fromHue(48) },
  { id: 'lavender', name: 'Lavender Dream', price: 350, ...fromHue(270) },
  { id: 'sunset', name: 'Sunset Orange', price: 450, ...fromHue(22) },
  { id: 'cherry', name: 'Cherry Red', price: 600, ...fromHue(355) },
  { id: 'midnight', name: 'Midnight Star', price: 900, ...fromHue(235, true) },
  { id: 'rainbow', name: 'Rainbow Magic', price: 1200, style: 'rainbow', main: '#ff9f43', light: '#ffd84d', dark: '#a66bff' },
  { id: 'gold', name: 'Golden Star', price: 1500, style: 'gold', main: '#ffcf3f', light: '#fff1a8', dark: '#e0a810', extra: 'crown' },
  { id: 'snow', name: 'Snow Princess', price: 1500, style: 'snow', main: '#e8f6ff', light: '#ffffff', dark: '#8fd0ff', extra: 'sparkles' },
];

// colours of the Maze's Design Studio
const SWATCH = {
  pink: '#ff6fa8', red: '#ff4d5e', orange: '#ff9f43', yellow: '#ffd84d', green: '#5cc46b', mint: '#6fe0c0',
  sky: '#5cc0ff', blue: '#4d6fff', purple: '#a66bff', white: '#ffffff', black: '#3a3340', rainbow: '#ff6fa8',
};

function readMaze() {
  try { return JSON.parse(localStorage.getItem(MAZE_KEY)) || {}; } catch (e) { return {}; }
}

const CAT_COLORS = ['#ff5fa2', '#ff4d5e', '#ff9f43', '#ffd84d', '#6fe0c0', '#5cc0ff', '#a66bff', '#ffffff', '#4a2340'];

export function createWardrobe({ game, mee, onCoins, cats }) {
  let state = { owned: ['pink'], wearing: 'pink', cats: {}, shape: 'aline', pattern: 'plain', custom: null, saved: [], acc: {} };
  let tab = 'mee', catKey = null;
  try { state = { ...state, ...JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') }; } catch (e) { /* fresh */ }
  const store = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ } };

  // outfits designed in Mee's Maze
  function designed() {
    const maze = readMaze();
    return (maze.myOutfits || []).map((o, i) => ({
      id: 'my-' + (o.id || i), name: o.name || 'My outfit ' + (i + 1), designed: true,
      main: SWATCH[o.color] || '#ff6fa8', light: SWATCH[o.color2] || '#ffffff', dark: SWATCH[o.color] || '#d93a7f',
      style: o.color === 'rainbow' ? 'rainbow' : null, extra: o.extra && o.extra !== 'none' ? o.extra : null,
    }));
  }
  const all = () => [...OUTFITS, ...designed()];
  function owns(o) {
    if (o.designed || o.price === 0 || state.owned.includes(o.id)) return true;
    const maze = readMaze();
    return (maze.outfits || []).includes(o.id);   // bought in Mee's Maze
  }

  // the colours (an outfit, or any colour you pick) + the dress style + the pattern
  function colorsFor(main, light) {
    const c = new THREE.Color(main);
    const dark = '#' + c.clone().offsetHSL(0, 0, -0.18).getHexString();
    return { main, light: light || '#' + c.clone().offsetHSL(0, 0, 0.18).getHexString(), dark };
  }
  function look() {
    const o = state.wearing === 'custom' && state.custom
      ? { id: 'custom', ...colorsFor(state.custom.main, state.custom.light) }
      : all().find((x) => x.id === state.wearing) || OUTFITS[0];
    return { ...o, shape: state.shape || 'aline', pattern: state.pattern || 'plain', acc: state.acc || {} };
  }
  function wear(id) {
    if (id !== 'custom' || !state.custom) state.wearing = (all().find((x) => x.id === id) || OUTFITS[0]).id;
    else state.wearing = 'custom';
    dressMee(mee, look());
    store();
  }
  const rewear = () => { dressMee(mee, look()); store(); };

  // ---------- the turning 3D model in the wardrobe ----------
  let pv = null;
  function preview() {
    if (!pv) {
      const canvas = panel.querySelector('canvas.preview');
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(2, devicePixelRatio));
      renderer.setSize(220, 220, false);
      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight('#ffffff', '#ffd7e6', 1.6));
      const sun = new THREE.DirectionalLight('#ffffff', 1.6);
      sun.position.set(2, 4, 3);
      scene.add(sun);
      const floor = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.05, 40), new THREE.MeshToonMaterial({ color: '#ffd7e6' }));
      floor.position.y = -0.03;
      scene.add(floor);
      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
      pv = { renderer, scene, camera, model: null, key: '', angle: 0, last: 0 };
      const loop = (t) => {
        if (panel.hidden) { pv.running = false; return; }
        const dt = Math.min(0.05, (t - pv.last) / 1000 || 0);
        pv.last = t;
        pv.angle += dt * 0.9;
        if (pv.model) { pv.model.rotation.y = pv.angle; spinExtras(pv.model, dt); }
        renderer.render(scene, camera);
        requestAnimationFrame(loop);
      };
      pv.start = () => { if (!pv.running) { pv.running = true; requestAnimationFrame(loop); } };
    }
    // who to show: Mee, or the cat you're dressing up
    let key, make;
    if (tab === 'cats') {
      const c = cats().find((x) => x.key === catKey);
      if (!c) return;
      const catLook = state.cats[catKey] || {};
      key = 'cat|' + c.coat + '|' + JSON.stringify(catLook);
      make = () => { const m = buildCat(c.coat || 'mochi'); dressCat(m, catLook); return m; };
    } else {
      key = 'mee|' + JSON.stringify(look());
      make = () => { const m = buildMee(); dressMee(m, look()); return m; };
    }
    if (key !== pv.key) {
      if (pv.model) pv.scene.remove(pv.model);
      pv.model = make();
      pv.scene.add(pv.model);
      pv.key = key;
      const h = tab === 'cats' ? 1.35 : 1.8;
      pv.camera.position.set(0, h * 0.62, h * 2.3);
      pv.camera.lookAt(0, h * 0.48, 0);
    }
    pv.start();
  }

  // ---------- the panel ----------
  const panel = document.getElementById('wardrobe-panel');
  // ---------- dressing up the cats ----------
  const applied = new Map();   // cat model -> look it's wearing now
  function dressCats() {
    for (const c of cats()) {
      const look = state.cats[c.key] || {};
      const k = JSON.stringify(look);
      if (applied.get(c.model) === k) continue;
      dressCat(c.model, look);
      applied.set(c.model, k);
    }
  }
  setInterval(dressCats, 1000);   // new staff cats get their outfit too
  function renderCats(grid) {
    const list = cats();
    if (!catKey || !list.find((c) => c.key === catKey)) catKey = list[0] && list[0].key;
    const look = state.cats[catKey] || (state.cats[catKey] = { hat: 'none', neck: 'none', color: CAT_COLORS[0] });
    const row = (title, cls, build) => {
      const h = document.createElement('h3');
      h.textContent = title;
      grid.appendChild(h);
      const r = document.createElement('div');
      r.className = 'chips ' + cls;
      build(r);
      grid.appendChild(r);
    };
    const chip = (r, label, on, fn, style) => {
      const b = document.createElement('button');
      b.className = 'chip' + (on ? ' on' : '');
      b.innerHTML = label;
      if (style) b.style.cssText = style;
      b.addEventListener('click', () => { fn(); sfx('pop'); store(); dressCats(); render(); });
      r.appendChild(b);
    };
    row('Which cat?', 'who', (r) => { for (const c of list) chip(r, '🐱 ' + c.name, c.key === catKey, () => { catKey = c.key; }); });
    row('Clothes', 'clothes', (r) => { for (const [id, name] of Object.entries(CAT_CLOTHES)) chip(r, name, (look.clothes || 'none') === id, () => { look.clothes = id; }); });
    row('Pattern', 'pattern', (r) => { for (const [id, name] of Object.entries(DRESS_PATTERNS)) chip(r, name, (look.pattern || 'plain') === id, () => { look.pattern = id; }); });
    row('Hair', 'cathair', (r) => { for (const [id, name] of Object.entries(CAT_HAIR)) chip(r, name, (look.hair || 'none') === id, () => { look.hair = id; }); });
    row('Bag', 'bag', (r) => { for (const [id, name] of Object.entries(BAGS)) chip(r, name, (look.bag || 'none') === id, () => { look.bag = id; }); });
    row('Glasses', 'glasses', (r) => { for (const [id, name] of Object.entries(GLASSES)) chip(r, name, (look.glasses || 'none') === id, () => { look.glasses = id; }); });
    row('On the head', 'hat', (r) => { for (const [id, name] of Object.entries(CAT_HATS)) chip(r, name, look.hat === id, () => { look.hat = id; }); });
    row('Round the neck', 'neck', (r) => { for (const [id, name] of Object.entries(CAT_NECKS)) chip(r, name, look.neck === id, () => { look.neck = id; }); });
    row('Colour', 'colors', (r) => { for (const col of CAT_COLORS) chip(r, '', look.color === col, () => { look.color = col; }, `background:${col}; width:34px; height:34px; border-radius:50%`); });
  }

  // dress styles, patterns, any colour, Surprise me and My dresses (as many as you like)
  function renderStyles(grid) {
    const row = (title, build) => {
      const h = document.createElement('h3');
      h.textContent = title;
      h.className = 'full';
      grid.appendChild(h);
      const r = document.createElement('div');
      r.className = 'chips full';
      build(r);
      grid.appendChild(r);
    };
    const chip = (r, label, on, fn) => {
      const b = document.createElement('button');
      b.className = 'chip' + (on ? ' on' : '');
      b.innerHTML = label;
      b.addEventListener('click', () => { fn(); sfx('pop'); rewear(); render(); });
      r.appendChild(b);
      return b;
    };
    row('Dress style', (r) => { for (const [id, name] of Object.entries(DRESS_STYLES)) chip(r, name, (state.shape || 'aline') === id, () => { state.shape = id; }); });
    row('Pattern', (r) => { for (const [id, name] of Object.entries(DRESS_PATTERNS)) chip(r, name, (state.pattern || 'plain') === id, () => { state.pattern = id; }); });
    row('Any colour you like', (r) => {
      const cur = state.custom || { main: '#7fd3ff', light: '#ffffff' };
      for (const [k, label] of [['main', 'Dress'], ['light', 'Trim']]) {
        const lab = document.createElement('label');
        lab.className = 'chip picker';
        lab.innerHTML = `${label} <input type="color" value="${cur[k]}">`;
        lab.querySelector('input').addEventListener('input', (e) => {
          state.custom = { ...cur, ...(state.custom || {}), [k]: e.target.value };
          state.wearing = 'custom';
          rewear();
          preview();
        });
        lab.querySelector('input').addEventListener('change', () => render());
        r.appendChild(lab);
      }
      chip(r, '🎲 Surprise me!', false, () => {
        const pick = (o) => { const k = Object.keys(o); return k[Math.floor(Math.random() * k.length)]; };
        state.shape = pick(DRESS_STYLES);
        state.pattern = Math.random() < 0.4 ? 'plain' : pick(DRESS_PATTERNS);
        const hue = Math.random();
        state.custom = { main: '#' + new THREE.Color().setHSL(hue, 0.8, 0.65).getHexString(), light: '#' + new THREE.Color().setHSL((hue + 0.15 + Math.random() * 0.5) % 1, 0.85, 0.82).getHexString() };
        state.wearing = 'custom';
      });
      chip(r, '💾 Save this dress', false, () => {
        state.saved = state.saved || [];
        state.saved.push({ name: DRESS_STYLES[state.shape || 'aline'] + ' ' + (state.saved.length + 1), wearing: state.wearing, custom: state.custom, shape: state.shape, pattern: state.pattern, acc: { ...(state.acc || {}) } });
      });
    });
    // accessories: hairdos, hats, bags, glasses, necklaces
    const acc = state.acc || (state.acc = {});
    row('Hairdo', (r) => { for (const [id, name] of Object.entries(MEE_HAIR)) chip(r, name, (acc.hair || 'buns') === id, () => { acc.hair = id; }); });
    row('Hair colour', (r) => { for (const c of HAIR_COLORS) { const b = chip(r, '', (acc.hairColor || HAIR_COLORS[0]) === c, () => { acc.hairColor = c; }); b.style.cssText = `background:${c}; width:34px; height:34px; border-radius:50%`; } });
    row('Hats', (r) => { for (const [id, name] of Object.entries(MEE_HATS)) chip(r, name, (acc.hat || 'chef') === id, () => { acc.hat = id; }); });
    row('Bags', (r) => { for (const [id, name] of Object.entries(BAGS)) chip(r, name, (acc.bag || 'none') === id, () => { acc.bag = id; }); });
    row('Glasses', (r) => { for (const [id, name] of Object.entries(GLASSES)) chip(r, name, (acc.glasses || 'none') === id, () => { acc.glasses = id; }); });
    row('Necklaces', (r) => { for (const [id, name] of Object.entries(NECKLACES)) chip(r, name, (acc.necklace || 'none') === id, () => { acc.necklace = id; }); });
    row('Accessory colour', (r) => { for (const c of CAT_COLORS) { const b = chip(r, '', (acc.color || CAT_COLORS[0]) === c, () => { acc.color = c; }); b.style.cssText = `background:${c}; width:34px; height:34px; border-radius:50%`; } });
    if ((state.saved || []).length) {
      row('My dresses', (r) => {
        state.saved.forEach((d, i) => {
          const b = chip(r, '👗 ' + d.name, false, () => { Object.assign(state, { wearing: d.wearing, custom: d.custom, shape: d.shape, pattern: d.pattern }); if (d.acc) state.acc = { ...d.acc }; });
          const x = document.createElement('span');
          x.className = 'del';
          x.textContent = '✖';
          x.title = 'Throw away';
          x.addEventListener('click', (e) => { e.stopPropagation(); state.saved.splice(i, 1); store(); sfx('pop'); render(); });
          b.appendChild(x);
        });
      });
    }
  }

  function render() {
    for (const t of panel.querySelectorAll('.tabs button')) t.classList.toggle('on', t.dataset.tab === tab);
    const grid = panel.querySelector('.outfits');
    grid.innerHTML = '';
    grid.classList.toggle('cats', tab === 'cats');
    panel.querySelector('.tip').textContent = tab === 'cats' ? 'Pick a cat, then dress it up! Everything here is free.' : 'Outfits from Mee\'s Maze are here too!';
    if (tab === 'cats') { renderCats(grid); preview(); return; }
    renderStyles(grid);
    preview();
    const h = document.createElement('h3');
    h.textContent = 'Colours';
    h.className = 'full';
    grid.appendChild(h);
    for (const o of all()) {
      const have = owns(o);
      const card = document.createElement('button');
      card.className = 'outfit' + (state.wearing === o.id ? ' wearing' : '') + (have ? '' : ' locked');
      const fill = o.style === 'rainbow' ? 'linear-gradient(180deg,#ff4d5e,#ff9f43,#ffd84d,#5cc46b,#5cc0ff,#a66bff)' : o.main;
      const price = state.wearing === o.id ? 'Wearing' : have ? 'Wear' : `🪙 ${o.price}`;
      const tooPoor = !have && game.coins < o.price;
      card.innerHTML = `<span class="dress" style="background:${fill}; border-color:${o.dark}"><i style="background:${o.light}"></i></span>
        <span class="name">${o.name}${o.extra ? ' ' + ({ crown: '👑', halo: '😇', wings: '🪽', cape: '🦸', sparkles: '✨' }[o.extra] || '') : ''}</span>
        <span class="price${tooPoor ? ' poor' : ''}">${price}</span>`;
      card.addEventListener('click', () => {
        if (have) { wear(o.id); sfx('pop'); render(); return; }
        if (game.coins < o.price) { sfx('nope'); return; }
        game.coins -= o.price;
        state.owned.push(o.id);
        onCoins();
        wear(o.id);
        sfx('buy');
        render();
      });
      grid.appendChild(card);
    }
  }
  function open(show) {
    panel.hidden = !show;
    game.keys = {};
    if (show) render();
  }
  const button = document.getElementById('wardrobe-button');
  button.addEventListener('click', () => { button.blur(); open(panel.hidden); });
  panel.querySelector('.close').addEventListener('click', () => open(false));
  for (const t of panel.querySelectorAll('.tabs button')) t.addEventListener('click', () => { tab = t.dataset.tab; sfx('tick'); render(); });
  setTimeout(dressCats, 0);

  wear(state.wearing);
  return { open, wear, get isOpen() { return !panel.hidden; }, get wearing() { return state.wearing; } };
}
