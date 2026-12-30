// Lets the game work with no internet.
// tools/build_site.py fills in the three values below, so this file changes
// whenever any game file changes. That is how a phone notices a new version.
//
// Each version is kept as its own complete copy, so old and new files never
// mix. Opening the game uses the newest complete copy; a game that is already
// open keeps the copy it started with. None of this touches the player's
// progress (that is in localStorage).
const APP = 'mees-restaurant';
const VERSION = 'b962a37e9b';
const FILES = {
  "app.webmanifest": "2ba66a7d74f6b00302ba651c64e1ebfe55917741dc267601c82d855d9f9e5dbb",
  "icons/cat-180.png": "6a4d2e7965ddedafd63857373bbd32b2bf8449ab6acaf4e42c8d576297e1d7df",
  "icons/cat-192.png": "91121d9dab9a333b2c57fb8c1facd7d6f3538bbe40709255e178aa8384d5bff3",
  "icons/cat-32.png": "086639b8e74bc21526664508691ac01887334f8f01bf3eccb60d209e0a068781",
  "icons/cat-512.png": "5efdb20b90de09b5442828a87704a976b098699469805273d6bdee4de570ef87",
  "icons/cat-maskable-192.png": "c8b017498137965e6e53d1c647301232dbc48be969db88a95bf911999c4dab79",
  "icons/cat-maskable-512.png": "0d79d029e92bd24e1465b2bdb3a901d2ae8dbd517ed9253ee050aa77687f78a3",
  "index.html": "56dffef7712711a98a5f311fae060578de73f9b30b0167a36988a741a5c6dd64",
  "lib/THREE-LICENSE": "8b378ebe60e2fe500158cb0ac71cb5e8b7d92953c2abcc63a0eb90499653b5bc",
  "lib/three.core.js": "613e370f76638fdef83926642bf256dc9615684922de1ce1f63a8583e5d78578",
  "lib/three.module.js": "104f56145899722094556490d787aae0617cc2fc3382f31df02d724ea1aee341",
  "offline.css": "62cfe8e54a0f210c8fae1e566ac1c441ebacf16c2387ce45599b0dc702f3b30a",
  "offline.js": "bc604d391793763101c598f3ff845c7027bd5d6406d072a300d0f33d5f8f5e89",
  "src/audio.js": "489e066b3010cedd828727eecf30cbd3e2cfca961cfd16c54ca9841ab516f125",
  "src/build.js": "c208859ee64226dd6898358eae7ed1bb523cf955ef9e1875989cf92ebe3c1eb2",
  "src/buttons.js": "15feaa51f6426088def3f6e3aa7413ef5dbc0fb71121ea64715e67dba8ddb071",
  "src/characters.js": "b577768036633502675b9872622298a3e01b2f6a042142ad9f33fa431a950240",
  "src/food.js": "209562e25045a8d1d19bd197a566347d76e396675778620eea9dbd2d97d80baa",
  "src/furniture.js": "3174a39f90d607f51387b98c56940e1c59ed3831d6f33c9b1b4cb3c98e165b97",
  "src/main.js": "2e9bfa61aed3d2f105e238e5755b4c64850b8e91fd01bd37a2a6b7e15cb9d327",
  "src/places.js": "d813f412258610d1ca23b56c386e5fee93575df4c8a25f2430a5e99f370e43df",
  "src/room.js": "5262205c6ea68c8b8ce1476e37d66ba1ce0b63e52fb85622a734aa80974aa73d",
  "src/service.js": "7ba61d8b154450931180f8073fe7279e134446087046dc60e6256da9213f9788",
  "src/wardrobe.js": "cab896b1cab86a16abe7986931cb5b2a9ddd218e53f34fce757b63dda1188472",
  "style.css": "5344e8fb6590bbbe987f640b675dd98cb8ffb7d435c231e8cfca2f098667d011"
}; // every file of the game, with its fingerprint

// Every site on the same github.io address shares one storage, so all names
// start with the game's name and we only ever delete our own.
const PREFIX = `offline:${APP}:`;
const NOTES = `${PREFIX}notes`; // remembers the newest version, and who uses which
const urlOf = (path) => new URL(path, self.registration.scope).href;

async function readNote(name) {
  const found = await (await caches.open(NOTES)).match(urlOf(`__note/${name}`));
  return found ? found.text() : null;
}
async function writeNote(name, text) {
  await (await caches.open(NOTES)).put(urlOf(`__note/${name}`), new Response(text));
}

async function fingerprint(buffer) {
  const hash = await crypto.subtle.digest('SHA-256', buffer);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Download one file and make sure it belongs to this version. (Just after
// publishing, the web server can still hand out an old file for a moment.)
async function download(cache, path) {
  const response = await fetch(urlOf(path), { cache: 'reload' });
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  const body = await response.arrayBuffer();
  if (await fingerprint(body) !== FILES[path]) throw new Error(`${path}: not this version yet`);
  const type = response.headers.get('Content-Type') || 'application/octet-stream';
  await cache.put(urlOf(path), new Response(body, { headers: { 'Content-Type': type } }));
}

// All files or nothing: if one fails, the old version stays in use and the
// browser tries again the next time the game is opened.
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const before = await readNote('newest');
    if (before === VERSION) return;
    const cache = await caches.open(PREFIX + VERSION);
    try {
      await Promise.all(Object.keys(FILES).map((path) => download(cache, path)));
    } catch (error) {
      await caches.delete(PREFIX + VERSION);
      throw error;
    }
    await writeNote('newest', VERSION);
    // Keep the version before this one: a game may be open with it right now.
    const keep = [NOTES, PREFIX + VERSION, PREFIX + before];
    for (const name of await caches.keys()) {
      if (name.startsWith(PREFIX) && !keep.includes(name)) await caches.delete(name);
    }
  })());
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = event.request.url.split(/[?#]/)[0];
  const scope = self.registration.scope;
  if (!url.startsWith(scope)) return;
  const opening = event.request.mode === 'navigate';
  event.respondWith((async () => {
    let version = opening ? null : await readNote(event.clientId);
    version ||= await readNote('newest');
    if (opening && event.resultingClientId) await writeNote(event.resultingClientId, version);
    const file = url === scope ? urlOf('index.html') : url;
    // look only if the copy exists (opening it would make an empty one)
    const saved = await caches.has(PREFIX + version) && await (await caches.open(PREFIX + version)).match(file);
    return saved || fetch(event.request);
  })());
});
