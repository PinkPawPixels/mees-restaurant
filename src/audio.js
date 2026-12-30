// Sound effects and music, made with the browser's Web Audio.
// There are no sound files: every sound is built from simple waves and
// a little noise, like an old game console.
//
// Browsers only allow sound after the player presses a key or clicks,
// so nothing plays until then.

let audio = null;     // the AudioContext, made on the first key press or click
let master = null;    // all sound goes through this
let sfxBus = null;    // sound effects volume
let musicBus = null;  // music volume
let noiseBuffer = null;

let soundOn = true;
let musicOn = true;

const SFX_VOLUME = 0.5;
const MUSIC_VOLUME = 0.22;

function start() {
  if (!audio) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    audio = new AudioContext();
    master = audio.createGain();
    master.gain.value = 0.8;
    master.connect(audio.destination);
    sfxBus = audio.createGain();
    sfxBus.gain.value = soundOn ? SFX_VOLUME : 0;
    sfxBus.connect(master);
    musicBus = audio.createGain();
    musicBus.gain.value = musicOn ? MUSIC_VOLUME : 0;
    musicBus.connect(master);
    // one second of random noise, for splashes and whooshes
    noiseBuffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (audio.state === 'suspended') audio.resume();
}
window.addEventListener('keydown', start);
window.addEventListener('mousedown', start);

function ready() {
  return audio && audio.state === 'running';
}

// ---------- settings ----------

export function setSoundOn(on) {
  soundOn = on;
  if (sfxBus) sfxBus.gain.setTargetAtTime(on ? SFX_VOLUME : 0, audio.currentTime, 0.02);
}

export function setMusicOn(on) {
  musicOn = on;
  if (musicBus) musicBus.gain.setTargetAtTime(on ? MUSIC_VOLUME : 0, audio.currentTime, 0.05);
}

// ---------- building blocks ----------

// Note names to frequencies: 'C4' is middle C, 'A4' is 440 Hz.
const NOTE_STEPS = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
function freq(note) {
  const match = /^([A-G])(#|b)?(\d)$/.exec(note);
  if (!match) return 0;
  let steps = NOTE_STEPS[match[1]] + (match[3] - 4) * 12;
  if (match[2] === '#') steps += 1;
  if (match[2] === 'b') steps -= 1;
  return 440 * 2 ** (steps / 12);
}

// One beep. 'to' slides the pitch while it plays.
function tone({ type = 'square', from, to = from, at = 0, length = 0.1, volume = 0.3, bus = sfxBus, attack = 0.005 }) {
  const t = audio.currentTime + at;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + length);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume, t + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(bus);
  osc.start(t);
  osc.stop(t + length + 0.02);
}

// A burst of filtered noise (water, whooshes).
function noise({ at = 0, length = 0.2, volume = 0.3, filter = 'bandpass', from = 2000, to = from, q = 1 }) {
  const t = audio.currentTime + at;
  const src = audio.createBufferSource();
  src.buffer = noiseBuffer;
  const f = audio.createBiquadFilter();
  f.type = filter;
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t);
  if (to !== from) f.frequency.exponentialRampToValueAtTime(to, t + length);
  const gain = audio.createGain();
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  src.connect(f).connect(gain).connect(sfxBus);
  src.start(t, Math.random() * 0.5);
  src.stop(t + length + 0.02);
}

function notes(list, { type = 'square', gap = 0.08, length = 0.12, volume = 0.22, at = 0 } = {}) {
  list.forEach((n, i) => { if (n) tone({ type, from: freq(n), at: at + i * gap, length, volume }); });
}

// ---------- sound effects ----------

const SOUNDS = {
  // menu
  tick: () => tone({ from: 880, length: 0.04, volume: 0.12 }),
  pop: () => tone({ type: 'triangle', from: 500, to: 1100, length: 0.09, volume: 0.3 }),
  start: () => notes(['C5', 'E5', 'G5', 'C6'], { gap: 0.06, length: 0.14 }),
  buy: () => notes(['E6', 'B6', 'E7'], { type: 'triangle', gap: 0.07, length: 0.2, volume: 0.25 }),
  nope: () => { tone({ from: 220, length: 0.12, volume: 0.18 }); tone({ from: 180, at: 0.12, length: 0.18, volume: 0.18 }); },
  // playing
  spray: () => noise({ length: 0.35, volume: 0.35, from: 3000, to: 900, q: 0.8 }),
  empty: () => tone({ type: 'triangle', from: 300, to: 200, length: 0.1, volume: 0.2 }),
  splash: () => { noise({ length: 0.25, volume: 0.3, filter: 'lowpass', from: 1500, to: 400 }); tone({ type: 'sine', from: 900, to: 300, length: 0.15, volume: 0.2 }); },
  shake: () => { for (let i = 0; i < 4; i++) noise({ at: i * 0.12, length: 0.08, volume: 0.15, from: 2500 }); },
  spit: () => { noise({ length: 0.3, volume: 0.25, filter: 'lowpass', from: 600, to: 2500 }); tone({ type: 'sawtooth', from: 120, to: 300, length: 0.25, volume: 0.12 }); },
  warn: () => tone({ type: 'sawtooth', from: 150, to: 110, length: 0.3, volume: 0.1 }),
  cat: () => {
    // a little "mew": a quick slide up and down, then sparkles
    tone({ type: 'triangle', from: 700, to: 1300, length: 0.12, volume: 0.3 });
    tone({ type: 'triangle', from: 1300, to: 900, at: 0.12, length: 0.15, volume: 0.25 });
    notes(['E6', 'G6', 'C7'], { type: 'sine', at: 0.25, gap: 0.06, length: 0.2, volume: 0.15 });
  },
  allCats: () => notes(['C6', 'E6', 'G6', 'C7', 'G6', 'C7'], { type: 'triangle', gap: 0.07, length: 0.18, volume: 0.22 }),
  locked: () => { tone({ type: 'square', from: 200, length: 0.07, volume: 0.15 }); tone({ type: 'square', from: 200, at: 0.1, length: 0.07, volume: 0.15 }); },
  hurt: () => { tone({ type: 'square', from: 500, to: 120, length: 0.3, volume: 0.25 }); noise({ length: 0.15, volume: 0.2, filter: 'lowpass', from: 800 }); },
  hmm: () => { tone({ type: 'triangle', from: freq('E5'), length: 0.15, volume: 0.2 }); tone({ type: 'triangle', from: freq('C5'), to: freq('G5'), at: 0.2, length: 0.25, volume: 0.2 }); },
  jump: () => tone({ type: 'square', from: 300, to: 900, length: 0.12, volume: 0.13 }),
  win: () => {
    notes(['G5', 'C6', 'E6', 'G6', null, 'E6', 'G6'], { gap: 0.11, length: 0.18, volume: 0.2 });
    notes(['C4', 'E4', 'G4', 'C5', null, 'C5', 'C5'], { type: 'triangle', gap: 0.11, length: 0.2, volume: 0.25 });
  },
  treasure: () => notes(['C6', 'E6', 'G6', 'C7', 'E7', 'G7'], { type: 'triangle', gap: 0.05, length: 0.18, volume: 0.2 }),
  dance: () => {
    // a bouncy little dance tune
    notes(['C6', 'G5', 'E6', 'G5', 'F6', 'A5', 'G6', null, 'E6', 'C6', 'G6', null, 'C7'], { gap: 0.13, length: 0.12, volume: 0.17 });
    notes(['C4', null, 'G3', null, 'F3', null, 'G3', null, 'C4', null, 'G3', null, 'C4'], { type: 'triangle', gap: 0.13, length: 0.2, volume: 0.28 });
  },
  star: () => notes(['C7', 'G7'], { type: 'triangle', gap: 0.05, length: 0.15, volume: 0.15 }),
  lose: () => notes(['G4', 'F#4', 'F4', 'E4'], { type: 'triangle', gap: 0.22, length: 0.3, volume: 0.28 }),
  pause: () => tone({ type: 'triangle', from: 700, to: 400, length: 0.12, volume: 0.25 }),
};

export function sfx(name) {
  if (!ready() || !soundOn || !SOUNDS[name]) return;
  SOUNDS[name]();
}

// ---------- music ----------
// Two short tunes that loop. Each line is one bar of eighth notes;
// '-' holds the note before, '.' is a rest.

const TUNES = {
  menu: {
    tempo: 104, // beats per minute
    melody: [
      'E5 - G5 - A5 - G5 E5', 'D5 - C5 - D5 - . .', 'E5 - G5 - C6 - B5 A5', 'G5 - - - . . . .',
      'A5 - G5 - E5 - D5 C5', 'D5 - E5 - G5 - . .', 'E5 - D5 - C5 - D5 E5', 'C5 - - - . . . .',
    ],
    bass: [
      'C3 . G3 . C3 . G3 .', 'G2 . D3 . G2 . D3 .', 'A2 . E3 . A2 . E3 .', 'E2 . B2 . E2 . B2 .',
      'F2 . C3 . F2 . C3 .', 'G2 . D3 . G2 . D3 .', 'F2 . C3 . G2 . D3 .', 'C3 . G3 . C3 . . .',
    ],
  },
  level: {
    tempo: 132,
    melody: [
      'A4 . C5 . E5 . D5 C5', 'D5 . E5 . . . . .', 'A4 . C5 . E5 . G5 E5', 'D5 . . . . . . .',
      'F5 . E5 . D5 . C5 D5', 'E5 . C5 . A4 . . .', 'G4 . A4 . C5 . B4 G4', 'A4 . . . . . . .',
    ],
    bass: [
      'A2 A2 E3 A2 A2 A2 E3 A2', 'G2 G2 D3 G2 G2 G2 D3 G2', 'F2 F2 C3 F2 F2 F2 C3 F2', 'E2 E2 B2 E2 E2 E2 G#2 E2',
      'D2 D2 A2 D2 D2 D2 A2 D2', 'A2 A2 E3 A2 A2 A2 E3 A2', 'E2 E2 B2 E2 E2 E2 B2 E2', 'A2 A2 E3 A2 A2 . . .',
    ],
  },
};

function parseTune(lines) {
  return lines.join(' ').split(/\s+/);
}

let tuneName = null;
let tuneStep = 0;
let nextStepTime = 0;
let timer = null;

// Plays a tune over and over: 'menu', 'level', or null for quiet.
export function playMusic(name) {
  if (name === tuneName) return;
  tuneName = name;
  tuneStep = 0;
  nextStepTime = 0;
  if (timer) clearInterval(timer);
  timer = null;
  if (name) timer = setInterval(scheduleMusic, 50);
}

// Notes are booked a little ahead of time so the beat stays steady.
function scheduleMusic() {
  if (!ready() || !tuneName) return;
  const tune = TUNES[tuneName];
  const melody = parseTune(tune.melody);
  const bass = parseTune(tune.bass);
  const stepLength = 60 / tune.tempo / 2; // eighth notes
  if (nextStepTime < audio.currentTime) nextStepTime = audio.currentTime + 0.05;
  while (nextStepTime < audio.currentTime + 0.2) {
    const at = nextStepTime - audio.currentTime;
    const i = tuneStep % melody.length;
    playPart(melody, i, at, stepLength, 'square', 0.16);
    playPart(bass, i, at, stepLength, 'triangle', 0.35);
    tuneStep++;
    nextStepTime += stepLength;
  }
}

function playPart(part, i, at, stepLength, type, volume) {
  const note = part[i];
  if (!note || note === '-' || note === '.') return;
  let held = 1;
  while (part[(i + held) % part.length] === '-') held++;
  tone({ type, from: freq(note), at, length: held * stepLength * 0.95, volume, bus: musicBus, attack: 0.01 });
}

// For testing: 'running' once sound is allowed, 'none' before the first key press.
export function audioState() {
  return audio ? audio.state : 'none';
}
