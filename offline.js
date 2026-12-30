// Saves the game for playing without internet, and offers new versions.
// A new version never interrupts a game: it starts with "Update now", or the
// next time the game is opened. (sw.js does the saving.)
(function () {
  if (!('serviceWorker' in navigator)) return;

  function note(text, buttons) {
    document.getElementById('offline-note')?.remove();
    const box = document.createElement('div');
    box.id = 'offline-note';
    box.setAttribute('role', 'status');
    box.append(text);
    for (const [label, action] of buttons) {
      const b = document.createElement('button');
      b.textContent = label;
      b.addEventListener('click', () => { box.remove(); action(); });
      box.append(b);
    }
    document.body.append(box);
    return box;
  }

  window.addEventListener('load', async () => {
    let reg;
    try {
      reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
    } catch (e) { return; } // the game still plays, just not offline

    const watch = (worker) => {
      if (!worker) return;
      const isUpdate = !!reg.active;
      worker.addEventListener('statechange', () => {
        if (worker.state !== 'installed') return; // "installed" = completely downloaded
        if (isUpdate) {
          note('✨ New version ready!', [['Update now', () => location.reload()], ['Later', () => {}]]);
        } else {
          const box = note('✅ Saved! You can play without internet.', []);
          setTimeout(() => box.remove(), 5000);
        }
      });
    };
    watch(reg.installing);
    reg.addEventListener('updatefound', () => watch(reg.installing));

    // Look for a new version when the player comes back or gets internet.
    const check = () => { if (navigator.onLine) reg.update().catch(() => {}); };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    window.addEventListener('online', check);
  });
})();
