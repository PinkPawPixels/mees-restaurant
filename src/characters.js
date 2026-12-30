// 3D characters for Mee's Restaurant, built from simple round shapes
// (spheres, cones and capsules) so they look soft and cute.
// Each one faces +z (towards the camera at the start).

import * as THREE from 'three';

const materials = new Map();
// Cartoon-style material, shared by everything with the same colour.
export function toon(color) {
  if (!materials.has(color)) materials.set(color, new THREE.MeshToonMaterial({ color }));
  return materials.get(color);
}

export const COLORS = {
  skin: '#ffd9c2', hair: '#5b2e1f', pink: '#ff5fa2', pinkLight: '#ffa3cb', pinkDark: '#d93a7f',
  white: '#ffffff', eye: '#3a1d33', blush: '#ff9cc0', mouth: '#c0326a',
};

function mesh(geometry, color, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, toon(color));
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

const sphere = (r, color, x, y, z) => mesh(new THREE.SphereGeometry(r, 24, 16), color, x, y, z);

function capsule(radius, length, color) {
  const m = mesh(new THREE.CapsuleGeometry(radius, length, 6, 12), color);
  m.geometry.translate(0, -length / 2 - radius * 0.5, 0); // hang down from the joint
  return m;
}

// A face on the front of a head of radius r at height y.
function face(group, y, r, eyeGap = 0.13) {
  for (const s of [-1, 1]) {
    const eye = sphere(r * 0.13, COLORS.eye, s * eyeGap, y - r * 0.02, r * 0.9);
    eye.scale.set(0.8, 1.15, 0.5);
    group.add(eye);
    const shine = sphere(r * 0.045, COLORS.white, s * eyeGap + r * 0.04, y + r * 0.05, r * 0.97);
    group.add(shine);
    const blush = sphere(r * 0.11, COLORS.blush, s * eyeGap * 1.55, y - r * 0.22, r * 0.84);
    blush.scale.set(1, 0.55, 0.3);
    group.add(blush);
  }
  const mouth = sphere(r * 0.09, COLORS.mouth, 0, y - r * 0.28, r * 0.93);
  mouth.scale.set(1.2, 0.7, 0.4);
  group.add(mouth);
}

// ---------- Mee ----------

export function buildMee() {
  const mee = new THREE.Group();
  const body = new THREE.Group();   // everything that bobs up and down
  mee.add(body);

  // legs and pink high heels
  const legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(s * 0.1, 0.42, 0);
    const leg = capsule(0.06, 0.26, COLORS.skin);
    hip.add(leg);
    const shoe = sphere(0.075, COLORS.pink, 0, -0.38, 0.04);
    shoe.scale.set(0.9, 0.6, 1.4);
    shoe.userData.part = 'main';
    hip.add(shoe);
    const heel = mesh(new THREE.CylinderGeometry(0.018, 0.012, 0.08), COLORS.pinkDark, 0, -0.43, -0.05);
    heel.userData.part = 'dark';
    hip.add(heel);
    body.add(hip);
    legs.push(hip);
  }

  // pink dress (a cone) with a white apron on the front
  const dress = mesh(new THREE.CylinderGeometry(0.17, 0.36, 0.5, 24), COLORS.pink, 0, 0.62, 0);
  dress.userData.part = 'dress';
  dress.userData.aline = true;
  body.add(dress);
  const hem = mesh(new THREE.TorusGeometry(0.35, 0.035, 8, 24), COLORS.pinkLight, 0, 0.38, 0);
  hem.rotation.x = Math.PI / 2;
  hem.userData.part = 'light';
  hem.userData.aline = true;
  body.add(hem);
  const apron = mesh(new THREE.CylinderGeometry(0.185, 0.375, 0.44, 24, 1, true, -0.85, 1.7), COLORS.white, 0, 0.6, 0);
  apron.material = new THREE.MeshToonMaterial({ color: COLORS.white, side: THREE.DoubleSide });
  apron.userData.aline = true;
  body.add(apron);
  const pocket = mesh(new THREE.BoxGeometry(0.12, 0.08, 0.02), COLORS.pinkLight, 0, 0.5, 0.31);
  pocket.rotation.x = -0.4;
  pocket.userData.part = 'light';
  pocket.userData.aline = true;
  body.add(pocket);
  const bow = new THREE.Group();
  bow.position.set(0, 0.86, 0.15);
  for (const s of [-1, 1]) {
    const wing = mesh(new THREE.ConeGeometry(0.05, 0.1, 12), COLORS.pinkDark, s * 0.05, 0, 0);
    wing.userData.part = 'dark';
    wing.rotation.z = s * Math.PI / 2;
    bow.add(wing);
  }
  body.add(bow);

  // arms
  const arms = [];
  for (const s of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.19, 0.84, 0);
    shoulder.rotation.z = s * 0.35;
    shoulder.add(capsule(0.05, 0.24, COLORS.skin));
    const hand = sphere(0.06, s > 0 ? '#ff8fbd' : COLORS.skin, 0, -0.34, 0); // oven mitt on one hand
    shoulder.add(hand);
    body.add(shoulder);
    arms.push(shoulder);
  }

  // head
  const head = new THREE.Group();
  head.position.y = 1.18;
  body.add(head);
  const R = 0.36;
  head.add(sphere(R, COLORS.skin, 0, 0, 0));
  // hair: a cap on top and the back of the head
  const cap = mesh(new THREE.SphereGeometry(R * 1.06, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), COLORS.hair, 0, 0.02, -0.01);
  head.add(cap);
  cap.userData.hair = true;
  const back = mesh(new THREE.SphereGeometry(R * 1.05, 32, 16, Math.PI, Math.PI, 0, Math.PI * 0.75), COLORS.hair, 0, 0, -0.01);
  head.add(back);
  back.userData.hair = true;
  // fringe swoop
  const fringe = mesh(new THREE.TorusGeometry(R * 0.78, 0.07, 8, 24, Math.PI * 0.9), COLORS.hair, 0, 0.17, 0.2);
  fringe.rotation.set(-0.5, 0, Math.PI * 0.05);
  head.add(fringe);
  fringe.userData.hair = true;
  face(head, -0.02, R);

  // buns with little cat ears and pink bows
  for (const s of [-1, 1]) {
    const bun = sphere(0.16, COLORS.hair, s * 0.33, 0.26, -0.04);
    bun.userData.hair = true;
    bun.userData.buns = true;
    head.add(bun);
    for (const e of [-1, 1]) {
      const ear = mesh(new THREE.ConeGeometry(0.06, 0.12, 12), COLORS.hair, s * 0.33 + e * 0.07, 0.43, -0.04);
      ear.rotation.z = -e * 0.35;
      ear.userData.hair = true;
      ear.userData.buns = true;
      head.add(ear);
    }
    const bunBow = sphere(0.045, COLORS.pink, s * 0.33, 0.4, 0.08);
    bunBow.scale.set(1.8, 0.8, 0.8);
    bunBow.userData.part = 'main';
    bunBow.userData.buns = true;
    head.add(bunBow);
  }

  // baker's hat (the crown's place while she bakes)
  const band = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.13, 24), COLORS.white, 0, 0.38, 0);
  head.add(band);
  const stripe = mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.035, 24), COLORS.pink, 0, 0.36, 0);
  stripe.userData.part = 'main';
  head.add(stripe);
  for (const [x, z, r] of [[0, 0, 0.2], [-0.13, 0.03, 0.15], [0.13, 0.03, 0.15], [0, -0.1, 0.15]]) {
    head.add(sphere(r, COLORS.white, x, 0.54, z));
  }

  mee.userData = { body, legs, arms, head, walkTime: 0, hat: [band, stripe, ...head.children.slice(-4)] };
  return mee;
}

// ---------- Mee's outfits (the Wardrobe) ----------
// outfit: { main, light, dark } colours, or style 'rainbow', and an extra
// (crown, halo, wings, cape or sparkles), like the outfits in Mee's Maze.
let rainbowTex = null;
function rainbowTexture() {
  if (rainbowTex) return rainbowTex;
  const c = document.createElement('canvas');
  c.width = 8; c.height = 128;
  const g = c.getContext('2d');
  ['#ff4d5e', '#ff9f43', '#ffd84d', '#5cc46b', '#5cc0ff', '#4d6fff', '#a66bff'].forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * 128 / 7, 8, 128 / 7 + 1); });
  rainbowTex = new THREE.CanvasTexture(c);
  rainbowTex.colorSpace = THREE.SRGBColorSpace;
  return rainbowTex;
}
// Dress shapes and patterns.
export const DRESS_STYLES = {
  aline: 'A-line', casual: 'Casual', chic: 'Chic', ballgown: 'Ball gown', princess: 'Princess', tutu: 'Party tutu',
  mermaid: 'Mermaid', sundress: 'Sundress', bubble: 'Bubble', cozy: 'Cozy sweater', sporty: 'Sporty', fairy: 'Fairy',
  tshirt: 'T-shirt + pants', shorts: 'T-shirt + shorts', pajamas: 'Pajamas',
};
export const DRESS_PATTERNS = { plain: 'Plain', stripes: 'Stripes', dots: 'Dots', hearts: 'Hearts', stars: 'Stars', checks: 'Checks', flowers: 'Flowers' };

const patternCache = new Map();
function patternTexture(pattern, main, light, rainbow) {
  const k = [pattern, main, light, rainbow].join('|');
  if (patternCache.has(k)) return patternCache.get(k);
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  if (rainbow) {
    ['#ff4d5e', '#ff9f43', '#ffd84d', '#5cc46b', '#5cc0ff', '#4d6fff', '#a66bff'].forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * 128 / 7, 128, 128 / 7 + 1); });
  } else { g.fillStyle = main; g.fillRect(0, 0, 128, 128); }
  g.fillStyle = light; g.strokeStyle = light;
  if (pattern === 'stripes') for (let x = 0; x < 128; x += 32) g.fillRect(x, 0, 12, 128);
  if (pattern === 'dots') for (let y = 8; y < 128; y += 32) for (let x = (y / 32) % 2 ? 24 : 8; x < 128; x += 32) { g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fill(); }
  if (pattern === 'checks') for (let y = 0; y < 128; y += 32) for (let x = (y / 32) % 2 ? 16 : 0; x < 128; x += 32) g.fillRect(x, y, 16, 16);
  const emoji = { hearts: '♥', stars: '★', flowers: '✿' }[pattern];
  if (emoji) {
    g.font = 'bold 26px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let y = 16; y < 128; y += 32) for (let x = (y / 16) % 4 ? 32 : 0; x <= 128; x += 64) g.fillText(emoji, x + 16, y);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  patternCache.set(k, tex);
  return tex;
}

function dressShape(style, mat, colors) {
  const g = new THREE.Group();
  const piece = (geo, m, x, y, z) => { const p = new THREE.Mesh(geo, m); p.position.set(x, y, z); p.castShadow = true; g.add(p); return p; };
  const light = toon(colors.light), dark = toon(colors.dark);
  const cone = (rt, rb, h, y, m = mat) => piece(new THREE.CylinderGeometry(rt, rb, h, 24), m, 0, y, 0);
  const ring = (r, t, y, m = light) => { const p = piece(new THREE.TorusGeometry(r, t, 8, 24), m, 0, y, 0); p.rotation.x = Math.PI / 2; return p; };
  const sleeves = (r, m = mat) => { for (const s of [-1, 1]) piece(new THREE.SphereGeometry(r, 14, 10), m, s * 0.2, 0.84, 0); };
  switch (style) {
    case 'casual':      // t-shirt and a short skirt
      cone(0.17, 0.21, 0.26, 0.74);
      sleeves(0.07);
      cone(0.2, 0.3, 0.2, 0.52, light);
      break;
    case 'chic':        // slim dress with a belt
      cone(0.16, 0.24, 0.58, 0.6);
      ring(0.18, 0.025, 0.73, dark);
      piece(new THREE.SphereGeometry(0.03, 10, 8), toon('#ffcf3f'), 0, 0.73, 0.19);
      break;
    case 'ballgown':    // a big wide skirt, all the way down to the floor
      cone(0.16, 0.2, 0.22, 0.76);
      cone(0.2, 0.6, 0.7, 0.37);
      ring(0.59, 0.04, 0.04);
      break;
    case 'princess':    // long layers down to the floor and puffy sleeves
      cone(0.16, 0.2, 0.22, 0.76);
      cone(0.2, 0.34, 0.22, 0.56, light);
      cone(0.28, 0.46, 0.24, 0.36);
      cone(0.38, 0.56, 0.24, 0.14, light);
      ring(0.55, 0.035, 0.03);
      sleeves(0.09, light);
      break;
    case 'tutu':        // a party tutu
      cone(0.16, 0.19, 0.26, 0.74);
      cone(0.19, 0.46, 0.08, 0.6, light);
      cone(0.19, 0.42, 0.08, 0.54);
      cone(0.19, 0.38, 0.08, 0.48, light);
      break;
    case 'mermaid':     // narrow, then a flared tail
      cone(0.17, 0.15, 0.36, 0.68);
      cone(0.15, 0.34, 0.18, 0.43);
      ring(0.33, 0.03, 0.34);
      break;
    case 'sundress':    // thin straps and a floaty skirt
      cone(0.15, 0.34, 0.46, 0.6);
      for (const s of [-1, 1]) piece(new THREE.BoxGeometry(0.03, 0.12, 0.03), light, s * 0.09, 0.88, 0.06);
      ring(0.33, 0.025, 0.38);
      break;
    case 'bubble': {    // a round puffy skirt
      cone(0.16, 0.19, 0.24, 0.75);
      const b = piece(new THREE.SphereGeometry(0.3, 24, 16), mat, 0, 0.52, 0);
      b.scale.set(1.05, 0.62, 1.05);
      ring(0.24, 0.035, 0.36);
      break;
    }
    case 'cozy':        // a long sweater dress with a thick collar
      cone(0.2, 0.28, 0.5, 0.62);
      ring(0.13, 0.05, 0.88);
      ring(0.27, 0.04, 0.39);
      sleeves(0.08);
      break;
    case 'sporty':      // a sporty top and a pleated skirt with a stripe
      cone(0.17, 0.2, 0.26, 0.74);
      ring(0.19, 0.02, 0.66, dark);
      cone(0.2, 0.33, 0.2, 0.52, light);
      ring(0.32, 0.02, 0.43, dark);
      break;
    case 'fairy': {     // pointy petals and little wings
      cone(0.16, 0.2, 0.24, 0.75);
      cone(0.19, 0.3, 0.24, 0.52);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const p = piece(new THREE.ConeGeometry(0.07, 0.18, 6), i % 2 ? light : mat, Math.sin(a) * 0.28, 0.33, Math.cos(a) * 0.28);
        p.rotation.x = Math.PI;
      }
      for (const s of [-1, 1]) {
        const w = piece(new THREE.SphereGeometry(0.16, 14, 10), new THREE.MeshToonMaterial({ color: '#e6f7ff', transparent: true, opacity: 0.75 }), s * 0.16, 0.85, -0.22);
        w.scale.set(1, 1.4, 0.15);
        w.rotation.z = s * 0.4;
      }
      break;
    }
    case 'tshirt':      // a T-shirt, the pants are on the legs (limbWear)
    case 'shorts':
      cone(0.17, 0.21, 0.32, 0.72);
      sleeves(0.07);
      cone(0.2, 0.21, 0.1, 0.5, style === 'tshirt' ? toon(DENIM) : light);
      break;
    case 'pajamas':     // a comfy top with buttons, and long pyjama pants
      cone(0.18, 0.22, 0.36, 0.7);
      ring(0.14, 0.03, 0.88);
      for (const y of [0.62, 0.72, 0.82]) piece(new THREE.SphereGeometry(0.022, 8, 6), toon('#ffffff'), 0, y, 0.2);
      cone(0.21, 0.22, 0.1, 0.5);
      break;
    default: break;
  }
  return g;
}

const DENIM = '#5b7fd6';
// pants and long sleeves sit on the legs and arms, so they move when Mee walks
function limbWear(mee, style, mat, colors) {
  for (const m of mee.userData.limbWear || []) m.parent && m.parent.remove(m);
  mee.userData.limbWear = [];
  const add = (parent, r, len, m) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.95, len, 14), m);
    p.position.y = -len / 2;
    p.castShadow = true;
    parent.add(p);
    mee.userData.limbWear.push(p);
  };
  if (style === 'tshirt') for (const leg of mee.userData.legs) add(leg, 0.08, 0.34, toon(DENIM));
  if (style === 'shorts') for (const leg of mee.userData.legs) add(leg, 0.085, 0.14, toon(colors.light));
  if (style === 'pajamas') {
    for (const leg of mee.userData.legs) add(leg, 0.08, 0.34, mat);
    for (const arm of mee.userData.arms) add(arm, 0.065, 0.26, mat);
  }
}

export function dressMee(mee, outfit) {
  const colors = { main: outfit.main, light: outfit.light, dark: outfit.dark, dress: outfit.main };
  const style = outfit.shape || 'aline';
  const pattern = outfit.pattern || 'plain';
  const rainbow = outfit.style === 'rainbow';
  const dressMat = (rainbow || pattern !== 'plain')
    ? new THREE.MeshToonMaterial({ map: patternTexture(pattern, colors.main, colors.light, rainbow) })
    : toon(colors.main);
  mee.traverse((o) => {
    const part = o.userData.part;
    if (o.userData.aline) o.visible = style === 'aline';
    if (!o.isMesh || !part) return;
    if (part === 'dress') o.material = dressMat;
    else o.material = toon(colors[part]);
  });
  const body = mee.userData.body;
  if (mee.userData.dressShape) body.remove(mee.userData.dressShape);
  mee.userData.dressShape = null;
  limbWear(mee, style, dressMat, colors);
  if (style !== 'aline') {
    mee.userData.dressShape = dressShape(style, dressMat, colors);
    body.add(mee.userData.dressShape);
  }
  // take off the old extra, put on the new one
  const head = mee.userData.head;
  if (mee.userData.extra) { mee.userData.extra.parent.remove(mee.userData.extra); mee.userData.extra = null; }
  for (const h of mee.userData.hat) h.visible = !['crown', 'halo'].includes(outfit.extra);
  const g = new THREE.Group();
  const gold = outfit.style === 'gold' ? '#fff1a8' : '#ffcf3f';
  if (outfit.extra === 'crown') {
    g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 20, 1, true), gold, 0, 0.4, 0));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      g.add(mesh(new THREE.ConeGeometry(0.05, 0.14, 8), gold, Math.sin(a) * 0.19, 0.5, Math.cos(a) * 0.19));
    }
    g.add(sphere(0.04, '#ff5fa2', 0, 0.42, 0.2));
    head.add(g);
  } else if (outfit.extra === 'halo') {
    const ring = mesh(new THREE.TorusGeometry(0.2, 0.03, 8, 28), gold, 0, 0.62, 0);
    ring.rotation.x = Math.PI / 2;
    ring.material = new THREE.MeshBasicMaterial({ color: '#fff4b0' });
    g.add(ring);
    head.add(g);
  } else if (outfit.extra === 'wings') {
    for (const s of [-1, 1]) {
      const wing = mesh(new THREE.SphereGeometry(0.22, 16, 10), '#ffffff', s * 0.2, 0.85, -0.25);
      wing.scale.set(1, 1.3, 0.2);
      wing.rotation.z = s * 0.5;
      wing.material = new THREE.MeshToonMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 });
      g.add(wing);
    }
    body.add(g);
  } else if (outfit.extra === 'cape') {
    const cape = mesh(new THREE.CylinderGeometry(0.18, 0.4, 0.7, 20, 1, true, Math.PI * 0.6, Math.PI * 0.8), colors.dark, 0, 0.6, -0.02);
    cape.material = new THREE.MeshToonMaterial({ color: colors.dark, side: THREE.DoubleSide });
    g.add(cape);
    body.add(g);
  } else if (outfit.extra === 'sparkles' || outfit.style === 'snow' || outfit.style === 'gold') {
    const shades = outfit.style === 'snow' ? ['#ffffff', '#d9f2ff'] : outfit.style === 'gold' ? ['#fff1a8', '#ffcf3f'] : ['#ff5fa2', '#ffd23f', '#7fd3ff'];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.035), new THREE.MeshBasicMaterial({ color: shades[i % shades.length] }));
      st.position.set(Math.cos(a) * 0.38, 0.45 + (i % 3) * 0.12, Math.sin(a) * 0.38);
      g.add(st);
    }
    g.userData.spin = true;
    body.add(g);
  }
  if (g.children.length) mee.userData.extra = g;
  accessorize(mee, outfit.acc || {}, outfit.extra);
}

// Swings arms and legs while walking, and breathes gently when standing.
// ---------- accessories: hairdos, hats, bags, glasses, necklaces ----------
export const MEE_HAIR = { buns: 'Cat buns', pigtails: 'Pigtails', ponytail: 'Ponytail', long: 'Long hair', braids: 'Braids', curly: 'Curly', bob: 'Short bob' };
export const HAIR_COLORS = ['#6b3f2a', '#2e2230', '#f2c14e', '#ff8fbd', '#7fb8ff', '#a66bff', '#ff7a45', '#f4f4f4'];
export const MEE_HATS = { chef: 'Chef hat', none: 'No hat', sunhat: 'Sun hat', headband: 'Bow headband', flowers: 'Flower crown', beanie: 'Beanie', tiara: 'Tiara' };
export const BAGS = { none: 'No bag', handbag: 'Handbag', backpack: 'Backpack', purse: 'Little purse', basket: 'Basket' };
export const GLASSES = { none: 'No glasses', round: 'Round glasses', sunglasses: 'Sunglasses', hearts: 'Heart glasses', stars: 'Star glasses' };
export const NECKLACES = { none: 'No necklace', pearls: 'Pearls', heart: 'Heart locket', bowtie: 'Bow tie', scarf: 'Scarf' };
export const CAT_HAIR = { none: 'None', tuft: 'Tuft', curls: 'Curls', fringe: 'Fringe', mohawk: 'Mohawk', bunny: 'Bunny ears' };

function glassesOn(head, kind, color, y, gap, z, r) {
  const g = new THREE.Group();
  if (!kind || kind === 'none') return g;
  const frame = toon(kind === 'sunglasses' ? '#2e2230' : color);
  for (const s of [-1, 1]) {
    if (kind === 'hearts' || kind === 'stars') {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const x = c.getContext('2d');
      x.fillStyle = color; x.font = 'bold 60px serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(kind === 'hearts' ? '♥' : '★', 32, 36);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const lens = new THREE.Mesh(new THREE.PlaneGeometry(r * 2.6, r * 2.6), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
      lens.position.set(s * gap, y, z + 0.01);
      g.add(lens);
    } else {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.16, 8, 20), frame);
      ring.position.set(s * gap, y, z);
      g.add(ring);
      if (kind === 'sunglasses') {
        const lens = new THREE.Mesh(new THREE.CircleGeometry(r, 20), new THREE.MeshBasicMaterial({ color: '#3a3340', transparent: true, opacity: 0.85 }));
        lens.position.set(s * gap, y, z);
        g.add(lens);
      }
    }
  }
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.12, r * 0.12, gap * 2 - r * 1.8, 6), frame);
  bridge.rotation.z = Math.PI / 2;
  bridge.position.set(0, y + r * 0.2, z);
  g.add(bridge);
  head.add(g);
  return g;
}

function bagOn(parent, kind, color, size = 1) {
  const g = new THREE.Group();
  const m = toon(color), strap = toon('#4a2340');
  if (kind === 'handbag') {
    g.add(mesh(new THREE.BoxGeometry(0.2, 0.15, 0.08), color, 0, -0.1, 0));
    const h = mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 16, Math.PI), '#4a2340', 0, -0.025, 0);
    g.add(h);
    g.add(sphere(0.02, '#ffcf3f', 0, -0.08, 0.045));
  } else if (kind === 'purse') {
    const p = mesh(new THREE.SphereGeometry(0.08, 14, 10), color, 0, 0, 0);
    p.scale.set(1.2, 0.8, 0.5);
    g.add(p);
    g.add(sphere(0.022, '#ffcf3f', 0, 0.04, 0.035));
  } else if (kind === 'backpack') {
    g.add(mesh(new THREE.BoxGeometry(0.28, 0.32, 0.14), color, 0, 0, 0));
    g.add(mesh(new THREE.BoxGeometry(0.2, 0.12, 0.05), '#ffffff', 0, -0.06, 0.08));
    for (const sx of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.035, 0.3, 0.03), '#4a2340', sx * 0.09, 0.02, 0.09));
  } else if (kind === 'basket') {
    g.add(mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.1, 16), '#d9a066', 0, -0.12, 0));
    const h = mesh(new THREE.TorusGeometry(0.1, 0.012, 6, 16, Math.PI), '#b97a45', 0, -0.07, 0);
    g.add(h);
    for (const [x, c] of [[-0.04, '#ff6fa8'], [0.04, color]]) g.add(sphere(0.04, c, x, -0.06, 0));
  }
  g.scale.setScalar(size);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  parent.add(g);
  void m; void strap;
  return g;
}

export function accessorize(mee, acc = {}, extra = null) {
  const d = mee.userData;
  for (const g of d.accessories || []) g.parent && g.parent.remove(g);
  d.accessories = [];
  const keep = (g) => { if (g) d.accessories.push(g); return g; };
  const head = d.head, body = d.body;
  const color = acc.color || '#ff5fa2';
  const hairColor = acc.hairColor || HAIR_COLORS[0];
  const hairMat = toon(hairColor);
  const style = acc.hair || 'buns';
  head.traverse((o) => {
    if (o.userData.buns) o.visible = style === 'buns';
    if (o.userData.hair && o.isMesh) o.material = hairMat;
  });
  const add = (parent, m) => { parent.add(m); keep(m); m.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return m; };
  const hair = new THREE.Group();
  const lock = (x, y, z, r, len, rz = 0) => {
    const c = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 12), hairMat);
    c.position.set(x, y, z);
    c.rotation.z = rz;
    hair.add(c);
    return c;
  };
  const tie = (x, y, z) => { const b = sphere(0.045, color, x, y, z); b.scale.set(1.8, 0.8, 0.8); hair.add(b); };
  if (style === 'pigtails') for (const s of [-1, 1]) { lock(s * 0.4, -0.08, -0.06, 0.08, 0.28, s * 0.35); tie(s * 0.36, 0.1, -0.02); }
  if (style === 'ponytail') { const t = lock(0, -0.05, -0.42, 0.09, 0.34); t.rotation.x = 0.35; tie(0, 0.14, -0.36); }
  if (style === 'long') {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.38, 24, 16, Math.PI * 0.85, Math.PI * 1.3), hairMat);
    b.scale.set(1.02, 1.55, 0.9);
    b.position.set(0, -0.16, -0.03);
    hair.add(b);
  }
  if (style === 'braids') for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) hair.add(sphere(0.065 - i * 0.004, hairColor, s * (0.36 + i * 0.01), 0.0 - i * 0.1, -0.05));
    tie(s * 0.38, -0.48, -0.05);
  }
  if (style === 'curly') for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    hair.add(sphere(0.1, hairColor, Math.sin(a) * 0.34, 0.12 + Math.cos(a * 2) * 0.05, Math.cos(a) * 0.3 - 0.06));
  }
  if (style === 'bob') for (const s of [-1, 1]) { const b = sphere(0.17, hairColor, s * 0.3, -0.08, -0.04); b.scale.set(0.7, 1.15, 1.1); hair.add(b); }
  if (hair.children.length) add(head, hair);

  // hats (Golden Star's crown and halo wear instead of a hat)
  const hatKind = extra === 'crown' || extra === 'halo' ? 'skip' : (acc.hat || 'chef');
  for (const m of d.hat) m.visible = hatKind === 'chef';
  const hat = new THREE.Group();
  if (hatKind === 'sunhat') {
    hat.add(mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.03, 32), '#f7dc9c', 0, 0.3, 0));
    hat.add(mesh(new THREE.SphereGeometry(0.3, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#f7dc9c', 0, 0.3, 0));
    hat.add(mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.07, 24), color, 0, 0.35, 0));
    hat.rotation.x = -0.12;
  } else if (hatKind === 'headband') {
    const band = mesh(new THREE.TorusGeometry(0.37, 0.03, 8, 24, Math.PI), color, 0, 0.05, 0.02);
    band.rotation.y = Math.PI / 2;
    band.rotation.z = 0;
    hat.add(band);
    for (const s of [-1, 1]) { const w = mesh(new THREE.ConeGeometry(0.09, 0.17, 12), color, s * 0.09, 0.42, 0.04); w.rotation.z = s * Math.PI / 2; hat.add(w); }
    hat.add(sphere(0.05, color, 0, 0.42, 0.05));
  } else if (hatKind === 'flowers') {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      hat.add(sphere(0.06, ['#ff6fa8', '#ffd84d', '#ffffff', color][i % 4], Math.sin(a) * 0.3, 0.3, Math.cos(a) * 0.28));
    }
  } else if (hatKind === 'beanie') {
    hat.add(mesh(new THREE.SphereGeometry(0.39, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), color, 0, 0.04, -0.01));
    hat.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 24), '#ffffff', 0, 0.2, 0));
    hat.add(sphere(0.08, '#ffffff', 0, 0.45, 0));
  } else if (hatKind === 'tiara') {
    const band = mesh(new THREE.TorusGeometry(0.3, 0.018, 6, 24, Math.PI), '#e0e6ff', 0, 0.26, 0.04);
    band.rotation.x = -0.25;
    hat.add(band);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.06), new THREE.MeshBasicMaterial({ color }));
    gem.position.set(0, 0.56, 0.12);
    hat.add(gem);
  }
  if (hat.children.length) add(head, hat);

  // glasses, necklace, bag
  keep(glassesOn(head, acc.glasses, color, -0.01, 0.13, 0.37, 0.075));
  const neck = new THREE.Group();
  if (acc.necklace === 'pearls' || acc.necklace === 'heart') {
    for (let i = 0; i < 14; i++) {
      const a = -Math.PI / 2 + ((i + 0.5) / 14) * Math.PI;
      neck.add(sphere(0.022, acc.necklace === 'pearls' ? '#fffaf0' : '#ffcf3f', Math.sin(a) * 0.15, 0.93 - Math.cos(a) * 0.04, Math.cos(a) * 0.15));
    }
    if (acc.necklace === 'heart') neck.add(sphere(0.045, color, 0, 0.86, 0.19));
  } else if (acc.necklace === 'bowtie') {
    for (const s of [-1, 1]) { const w = mesh(new THREE.ConeGeometry(0.06, 0.12, 12), color, s * 0.06, 0.92, 0.17); w.rotation.z = s * Math.PI / 2; neck.add(w); }
    neck.add(sphere(0.03, color, 0, 0.92, 0.18));
  } else if (acc.necklace === 'scarf') {
    const r = mesh(new THREE.TorusGeometry(0.15, 0.05, 8, 20), color, 0, 0.94, 0);
    r.rotation.x = Math.PI / 2;
    neck.add(r);
    neck.add(mesh(new THREE.BoxGeometry(0.08, 0.2, 0.04), color, 0.07, 0.82, 0.16));
  }
  if (neck.children.length) add(body, neck);
  const bag = acc.bag || 'none';
  if (bag === 'handbag' || bag === 'basket') { const g = bagOn(d.arms[0], bag, color); g.position.y = -0.36; keep(g); }
  if (bag === 'purse') { const g = bagOn(body, bag, color); g.position.set(-0.22, 0.52, 0.1); keep(g);
    const strap = mesh(new THREE.TorusGeometry(0.26, 0.012, 6, 30), '#4a2340', -0.02, 0.72, 0.02); strap.rotation.set(0, Math.PI / 2, 0.75); strap.scale.set(1, 1.1, 0.75); add(body, strap); }
  if (bag === 'backpack') { const g = bagOn(body, bag, color); g.position.set(0, 0.7, -0.25); keep(g); }
}

// cats' hair, bags and glasses
export function catAccessories(cat, look, color) {
  const d = cat.userData;
  const hair = new THREE.Group();
  const fur = d.head.children[0].material;   // the same fur as the cat's head
  const h = look.hair || 'none';
  if (h === 'tuft') for (const [x, rz] of [[-0.05, 0.4], [0, 0], [0.05, -0.4]]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.14, 8), fur); c.position.set(x, 0.32, 0.05); c.rotation.z = rz; hair.add(c); }
  if (h === 'curls') for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI - Math.PI / 2; const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), fur); b.position.set(Math.sin(a) * 0.15, 0.26 + Math.cos(a) * 0.03, 0.08 + Math.cos(a) * 0.04); hair.add(b); }
  if (h === 'fringe') { const f = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 8, 20, Math.PI * 0.9), fur); f.position.set(0, 0.1, 0.17); f.rotation.set(-0.5, 0, 0.1); hair.add(f); }
  if (h === 'mohawk') for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 8), fur); c.position.set(0, 0.3 - Math.abs(i - 2) * 0.02, 0.14 - i * 0.07); c.rotation.x = -0.3 + i * 0.15; hair.add(c); }
  if (h === 'bunny') for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.22, 6, 10), toon('#ffffff')); e.position.set(s * 0.09, 0.42, -0.02); e.rotation.z = -s * 0.15; hair.add(e); const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.16, 6, 8), toon('#ffb3d1')); inner.position.set(s * 0.09, 0.42, 0.02); inner.rotation.z = -s * 0.15; hair.add(inner); }
  if (hair.children.length) { d.head.add(hair); d.dressUp.push(hair); }
  const gl = glassesOn(d.head, look.glasses, color, -0.02, 0.12, 0.3, 0.07);
  if (gl.parent) d.dressUp.push(gl);
  const bag = look.bag || 'none';
  if (bag === 'backpack') { const g = bagOn(d.body, 'backpack', color, 0.7); g.position.set(0, 0.62, -0.12); g.rotation.x = -Math.PI / 2; d.dressUp.push(g); }
  if (bag === 'purse' || bag === 'handbag' || bag === 'basket') {
    const g = bagOn(d.body, bag === 'basket' ? 'basket' : 'purse', color, 0.8);
    g.position.set(0.3, bag === 'basket' ? 0.42 : 0.3, 0.05);
    d.dressUp.push(g);
    if (bag !== 'basket') { const strap = mesh(new THREE.TorusGeometry(0.3, 0.012, 6, 30), '#4a2340', 0, 0.38, -0.02); strap.rotation.set(0, Math.PI / 2, 0); strap.scale.set(1, 0.9, 1.15); d.body.add(strap); d.dressUp.push(strap); }
  }
}

export function spinExtras(mee, dt) {
  const e = mee.userData.extra;
  if (e && e.userData.spin) e.rotation.y += dt * 1.5;
}

export function animateWalker(character, walking, dt) {
  const d = character.userData;
  d.walkTime += dt * (walking ? 10 : 2);
  const swing = walking ? Math.sin(d.walkTime) * 0.6 : 0;
  d.legs[0].rotation.x = swing;
  d.legs[1].rotation.x = -swing;
  if (d.arms) {
    d.arms[0].rotation.x = -swing * 0.8;
    d.arms[1].rotation.x = swing * 0.8;
  }
  d.body.position.y = walking ? Math.abs(Math.sin(d.walkTime)) * 0.05 : Math.sin(d.walkTime) * 0.008;
}

// ---------- cats ----------

export const CAT_COATS = {
  mochi: { fur: '#fffaf2', patch: '#f2994a', ear: '#ffc2d6', eye: '#6a4b8c' },
  snow:  { fur: '#ffffff', patch: null, ear: '#ffc2d6', eye: '#4a7fd6' },
  peach: { fur: '#ffc58f', patch: '#ef9a52', ear: '#ffb3a7', eye: '#4b9a54' },
  ash:   { fur: '#c6c9d8', patch: null, ear: '#ffbfd2', eye: '#d39a1c' },
  cocoa: { fur: '#a8785a', patch: '#7d523b', ear: '#f2b8b0', eye: '#7a4a20' },
  cream: { fur: '#fff0d6', patch: '#d9a066', ear: '#ffc2d6', eye: '#4b9a54' },
  ginger: { fur: '#f2994a', patch: '#d97a2b', ear: '#ffc2a7', eye: '#3f7a3a' },
  midnight: { fur: '#4a4458', patch: null, ear: '#ff9dbf', eye: '#ffd23f' },
  calico: { fur: '#ffffff', patch: '#3a2a24', ear: '#ffc2d6', eye: '#d39a1c' },
  silver: { fur: '#e6e8f0', patch: '#b8bccb', ear: '#ffc2d6', eye: '#4a7fd6' },
};

// a new cat look, so every extra staff cat is a different cat
export function randomCoat() {
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const fur = pick(['#fffaf2', '#ffffff', '#ffc58f', '#c6c9d8', '#a8785a', '#4a4458', '#f2994a', '#fff0d6', '#e6e8f0', '#3a2a24', '#d9b38c', '#b9a3d6']);
  const patch = pick([null, null, '#f2994a', '#3a2a24', '#7d523b', '#ffffff', '#b8bccb', '#d97a2b', '#ffc2d6']);
  return { fur, patch: patch === fur ? null : patch, ear: pick(['#ffc2d6', '#ffb3a7', '#ff9dbf']), eye: pick(['#4a7fd6', '#4b9a54', '#d39a1c', '#6a4b8c', '#7a4a20']) };
}

export function buildCat(coat = 'mochi', options = {}) {
  const c = typeof coat === 'object' ? coat : (CAT_COATS[coat] || CAT_COATS.mochi);
  const cat = new THREE.Group();
  const body = new THREE.Group();
  cat.add(body);

  const torso = sphere(0.28, c.fur, 0, 0.32, -0.05);
  torso.scale.set(1, 1, 1.15);
  body.add(torso);
  const legs = [];
  for (const [x, z] of [[-0.13, 0.12], [0.13, 0.12], [-0.13, -0.2], [0.13, -0.2]]) {
    const leg = new THREE.Group();
    leg.position.set(x, 0.18, z);
    leg.add(capsule(0.065, 0.08, c.fur));
    body.add(leg);
    legs.push(leg);
  }
  // tail
  const tail = new THREE.Group();
  tail.position.set(0, 0.38, -0.33);
  const tailMesh = mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 16, Math.PI * 0.9), c.patch || c.fur, 0, 0.18, 0);
  tailMesh.rotation.y = Math.PI / 2;
  tail.add(tailMesh);
  body.add(tail);

  const head = new THREE.Group();
  head.position.set(0, 0.72, 0.1);
  body.add(head);
  const R = 0.3;
  const skull = sphere(R, c.fur, 0, 0, 0);
  skull.scale.set(1.12, 0.95, 1);
  head.add(skull);
  if (c.patch) {
    const patch = mesh(new THREE.SphereGeometry(R * 1.01, 16, 12, 0, Math.PI * 0.7, 0, Math.PI * 0.45), c.patch, 0, 0, 0);
    patch.scale.set(1.12, 0.95, 1);
    head.add(patch);
  }
  for (const s of [-1, 1]) {
    const ear = mesh(new THREE.ConeGeometry(0.1, 0.18, 12), c.fur, s * 0.19, 0.25, 0);
    ear.rotation.z = -s * 0.3;
    head.add(ear);
    const inner = mesh(new THREE.ConeGeometry(0.06, 0.11, 12), c.ear, s * 0.185, 0.24, 0.05);
    inner.rotation.z = -s * 0.3;
    head.add(inner);
  }
  face(head, -0.02, R, 0.12);
  const nose = sphere(0.03, '#ff8fb0', 0, -0.06, R * 0.98);
  head.add(nose);

  if (options.bowTie) {
    const tie = new THREE.Group();
    tie.position.set(0, 0.5, 0.2);
    for (const s of [-1, 1]) {
      const wing = mesh(new THREE.ConeGeometry(0.07, 0.13, 12), COLORS.pink, s * 0.065, 0, 0);
      wing.rotation.z = s * Math.PI / 2;
      tie.add(wing);
    }
    tie.add(sphere(0.035, COLORS.pinkDark, 0, 0, 0.02));
    body.add(tie);
  }

  cat.userData = { body, legs: [legs[0], legs[3]], allLegs: legs, tail, head, walkTime: 0 };
  return cat;
}

export function animateCat(cat, walking, dt) {
  const d = cat.userData;
  d.walkTime += dt * (walking ? 12 : 2.5);
  const swing = walking ? Math.sin(d.walkTime) * 0.6 : 0;
  d.allLegs.forEach((leg, i) => { leg.rotation.x = (i === 0 || i === 3 ? 1 : -1) * swing; });
  d.tail.rotation.z = Math.sin(d.walkTime * 0.7) * 0.3;
  d.body.position.y = walking ? Math.abs(Math.sin(d.walkTime)) * 0.04 : 0;
}

// ---------- people customers ----------

export const PERSON_LOOKS = [
  { skin: '#ffd9c2', hair: '#3b2418', top: '#7fc8ff', bottom: '#4a6fa5', style: 'short' },
  { skin: '#f1c19d', hair: '#e8b04a', top: '#ffd23f', bottom: '#ff8f80', style: 'pony' },
  { skin: '#c98d62', hair: '#1f1410', top: '#9ad1a8', bottom: '#5c7f63', style: 'puffs' },
  { skin: '#8d5a3b', hair: '#140c08', top: '#c9a7ff', bottom: '#6d5a9c', style: 'short' },
  { skin: '#ffe3d1', hair: '#c4462e', top: '#ff9dbf', bottom: '#ffffff', style: 'pony' },
  { skin: '#e0ac86', hair: '#5b2e1f', top: '#ff9d6e', bottom: '#3d3d5c', style: 'puffs' },
];

export function buildPerson(look = PERSON_LOOKS[0]) {
  const person = new THREE.Group();
  const body = new THREE.Group();
  person.add(body);

  const legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(s * 0.1, 0.42, 0);
    hip.add(capsule(0.07, 0.24, look.bottom));
    const shoe = sphere(0.08, '#4a2340', 0, -0.38, 0.04);
    shoe.scale.set(0.9, 0.6, 1.3);
    hip.add(shoe);
    body.add(hip);
    legs.push(hip);
  }
  const shirt = mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.48, 20), look.top, 0, 0.64, 0);
  body.add(shirt);
  const arms = [];
  for (const s of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.24, 0.84, 0);
    shoulder.rotation.z = s * 0.25;
    shoulder.add(capsule(0.055, 0.24, look.top));
    shoulder.add(sphere(0.06, look.skin, 0, -0.34, 0));
    body.add(shoulder);
    arms.push(shoulder);
  }
  const head = new THREE.Group();
  head.position.y = 1.16;
  body.add(head);
  const R = 0.33;
  head.add(sphere(R, look.skin, 0, 0, 0));
  head.add(mesh(new THREE.SphereGeometry(R * 1.06, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.4), look.hair, 0, 0.02, -0.01));
  head.add(mesh(new THREE.SphereGeometry(R * 1.05, 32, 16, Math.PI, Math.PI, 0, Math.PI * 0.7), look.hair, 0, 0, -0.01));
  if (look.style === 'pony') head.add(sphere(0.13, look.hair, 0, 0.12, -0.36));
  if (look.style === 'puffs') for (const s of [-1, 1]) head.add(sphere(0.15, look.hair, s * 0.3, 0.22, -0.05));
  face(head, -0.02, R);

  person.userData = { body, legs, arms, head, walkTime: 0 };
  return person;
}

// ---------- dressing up cats (the Wardrobe's Cats tab) ----------
// look: { hat, neck, color }. hat: bow, crown, party, flower, tiara.
// neck: bowtie, scarf, bell, cape.
export const CAT_HATS = { none: 'None', bow: 'Bow', crown: 'Crown', party: 'Party hat', flower: 'Flower', tiara: 'Tiara' };
export const CAT_NECKS = { none: 'None', bowtie: 'Bow tie', scarf: 'Scarf', bell: 'Bell', cape: 'Cape' };
export const CAT_CLOTHES = { none: 'None', tshirt: 'T-shirt', dress: 'Dress', tutu: 'Tutu', sweater: 'Sweater', pajamas: 'Pajamas', ballgown: 'Ball gown' };
export function dressCat(cat, look = {}) {
  const d = cat.userData;
  if (d.dressUp) for (const g of d.dressUp) g.parent && g.parent.remove(g);
  d.dressUp = [];
  const color = look.color || '#ff5fa2';
  const hat = new THREE.Group(), neck = new THREE.Group();
  const gold = '#ffcf3f';
  if (look.hat === 'bow') {
    for (const s of [-1, 1]) {
      const w = mesh(new THREE.ConeGeometry(0.07, 0.14, 12), color, s * 0.07, 0, 0);
      w.rotation.z = s * Math.PI / 2;
      hat.add(w);
    }
    hat.add(sphere(0.04, color, 0, 0, 0.01));
    hat.position.set(0.17, 0.26, 0.05);
    hat.rotation.z = -0.4;
  } else if (look.hat === 'crown') {
    hat.add(mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.07, 16, 1, true), gold, 0, 0, 0));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      hat.add(mesh(new THREE.ConeGeometry(0.035, 0.1, 8), gold, Math.sin(a) * 0.13, 0.07, Math.cos(a) * 0.13));
    }
    hat.add(sphere(0.03, color, 0, 0.01, 0.14));
    hat.position.set(0, 0.3, 0);
  } else if (look.hat === 'party') {
    hat.add(mesh(new THREE.ConeGeometry(0.11, 0.3, 16), color, 0, 0.15, 0));
    hat.add(sphere(0.04, '#ffffff', 0, 0.31, 0));
    hat.position.set(0, 0.26, 0);
    hat.rotation.z = 0.15;
  } else if (look.hat === 'flower') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      hat.add(sphere(0.045, color, Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0));
    }
    hat.add(sphere(0.035, '#ffd23f', 0, 0, 0.02));
    hat.position.set(-0.17, 0.24, 0.12);
  } else if (look.hat === 'tiara') {
    const band = mesh(new THREE.TorusGeometry(0.2, 0.018, 6, 20, Math.PI), '#e0e6ff', 0, 0, 0);
    band.rotation.x = -0.3;
    hat.add(band);
    hat.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.05), new THREE.MeshBasicMaterial({ color })));
    hat.children[1].position.set(0, 0.2, 0.05);
    hat.position.set(0, 0.12, 0.05);
  }
  if (look.neck === 'bowtie') {
    for (const s of [-1, 1]) {
      const w = mesh(new THREE.ConeGeometry(0.07, 0.13, 12), color, s * 0.065, 0, 0);
      w.rotation.z = s * Math.PI / 2;
      neck.add(w);
    }
    neck.add(sphere(0.035, color, 0, 0, 0.02));
    neck.position.set(0, 0.5, 0.21);
  } else if (look.neck === 'scarf') {
    const ring = mesh(new THREE.TorusGeometry(0.17, 0.05, 8, 20), color, 0, 0, 0);
    ring.rotation.x = Math.PI / 2;
    neck.add(ring);
    neck.add(mesh(new THREE.BoxGeometry(0.08, 0.18, 0.04), color, 0.08, -0.1, 0.17));
    neck.position.set(0, 0.5, 0.08);
  } else if (look.neck === 'bell') {
    const ring = mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 20), color, 0, 0, 0);
    ring.rotation.x = Math.PI / 2;
    neck.add(ring);
    neck.add(sphere(0.05, gold, 0, -0.04, 0.17));
    neck.position.set(0, 0.5, 0.08);
  } else if (look.neck === 'cape') {
    const cape = mesh(new THREE.CylinderGeometry(0.14, 0.3, 0.4, 16, 1, true, Math.PI * 0.6, Math.PI * 0.8), color, 0, 0.32, -0.05);
    cape.material = new THREE.MeshToonMaterial({ color, side: THREE.DoubleSide });
    neck.add(cape);
  }
  // clothes on the cat's tummy and back, like Mee's
  const clothes = new THREE.Group();
  if (look.clothes && look.clothes !== 'none') {
    const pattern = look.pattern || 'plain';
    const trim = look.color === '#ffffff' ? '#ffb3d1' : '#ffffff';
    const tex = pattern !== 'plain' ? patternTexture(pattern, color, trim, false) : null;
    const mat = new THREE.MeshToonMaterial({ color: tex ? '#ffffff' : color, map: tex, side: THREE.DoubleSide });
    const trimMat = toon(trim);
    const shell = (theta, grow = 1.07) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 16, 0, Math.PI * 2, 0, theta), mat);
      m.position.set(0, 0.32, -0.05);
      m.scale.set(grow, grow, 1.15 * grow);
      m.castShadow = true;
      clothes.add(m);
    };
    const skirt = (rt, rb, h, y, m = mat) => {
      const k = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 28, 1, true), m);
      k.position.set(0, y, -0.05);
      k.scale.z = 1.2;
      k.castShadow = true;
      clothes.add(k);
    };
    const collar = () => {
      const c = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 8, 20), trimMat);
      c.position.set(0, 0.5, 0.17);
      c.rotation.x = Math.PI / 2 - 0.5;
      clothes.add(c);
    };
    const sleeves = (len) => {
      for (const leg of d.allLegs) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.075, len, 12), mat);
        p.position.y = -len / 2 + 0.03;
        leg.add(p);
        d.dressUp.push(p);
      }
    };
    switch (look.clothes) {
      case 'tshirt': shell(Math.PI * 0.62); collar(); sleeves(0.07); break;
      case 'dress': shell(Math.PI * 0.6); skirt(0.29, 0.36, 0.16, 0.2); collar(); break;
      case 'tutu': shell(Math.PI * 0.5); skirt(0.27, 0.42, 0.05, 0.27, toon(trim)); skirt(0.27, 0.4, 0.05, 0.23); skirt(0.27, 0.38, 0.05, 0.19, toon(trim)); break;
      case 'sweater': shell(Math.PI * 0.7, 1.09); collar(); sleeves(0.11); break;
      case 'pajamas': shell(Math.PI * 0.66); sleeves(0.14); for (const z of [0.05, 0.14]) { const b = sphere(0.02, '#ffffff', 0, 0.42 - z * 0.6, 0.24 + z * 0.1); clothes.add(b); } break;
      case 'ballgown': shell(Math.PI * 0.58); skirt(0.29, 0.5, 0.26, 0.15); collar(); break;
      default: break;
    }
  }
  if (clothes.children.length) { d.body.add(clothes); d.dressUp.push(clothes); }
  catAccessories(cat, look, color);
  if (hat.children.length) { d.head.add(hat); d.dressUp.push(hat); }
  if (neck.children.length) { d.body.add(neck); d.dressUp.push(neck); }
}
