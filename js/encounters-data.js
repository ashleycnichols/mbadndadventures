// ============================================================
// BOOK DATA LOADER
// window.MONSTERS (keyed by id) and window.ENCOUNTERS (in adventure order)
// come from the campaign's DM-only database path dm/book, never from this
// public repo. The DM imports the book file once from Settings
// ("Import book data", e.g. private/death-house.json, which git ignores).
// Both objects are filled in place, so modules that kept a reference see
// the update; listen to Session 'book' (or 'dm') to re-render.
// ============================================================
(function () {
  window.MONSTERS = window.MONSTERS || {};
  window.ENCOUNTERS = window.ENCOUNTERS || [];
  let lastStamp = null;

  function apply(book) {
    const stamp = book ? (book.importedAt || 1) : null;
    if (stamp === lastStamp) return false;
    lastStamp = stamp;
    Object.keys(window.MONSTERS).forEach(k => delete window.MONSTERS[k]);
    Object.assign(window.MONSTERS, (book && book.monsters) || {});
    // Firebase drops empty lists (and turns long lists into keyed objects), so put them back as lists
    const list = v => Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.values(v) : []);
    Object.keys(window.MONSTERS).forEach(k => {
      const m = window.MONSTERS[k];
      m.id = m.id || k;
      m.traits = list(m.traits); m.actions = list(m.actions); m.reactions = list(m.reactions);
      m.stats = Object.assign({ str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, m.stats || {});
    });
    let enc = list(book && book.encounters);
    enc.forEach(e => { e.creatures = list(e.creatures); });
    window.ENCOUNTERS.splice(0, window.ENCOUNTERS.length, ...enc);
    return true;
  }

  const BookData = {
    loaded() { return window.ENCOUNTERS.length > 0; },
    // data: { monsters:{}, encounters:[] }
    importData(data) {
      if (!data || typeof data !== 'object' || !data.monsters || !data.encounters) throw new Error('This file has no monsters and encounters.');
      const book = { title: data.title || '', source: data.source || '', monsters: data.monsters, encounters: data.encounters, importedAt: Date.now() };
      apply(book);
      if (window.Session) { Session.setDM('book', book); Session.emit('book', book); }
      return { monsters: Object.keys(book.monsters).length, encounters: book.encounters.length };
    },
    importFile(file) {
      return file.text().then(t => BookData.importData(JSON.parse(t)));
    },
  };
  window.BookData = BookData;

  if (window.Session) {
    Session.on('dm', dm => { if (apply(dm && dm.book)) Session.emit('book', dm && dm.book); });
    // Offline test mode: load the local book file automatically
    Session.on('launch', () => {
      if (!window._fakeMode || !Session.isDM() || BookData.loaded()) return;
      const get = f => fetch('private/' + f).then(r => r.ok ? r.json() : null).catch(() => null);
      get('curse-of-strahd.json').then(d => d || get('death-house.json')).then(d => { if (d && !BookData.loaded()) BookData.importData(d); });
      // room text (dm/rooms), only if the campaign has none yet
      if (!(Session.get('dm') || {}).rooms) get('cos-rooms.json').then(d => { if (d) Session.setDM('rooms', d); });
    });
  }

  // Settings (DM): import the book file into this campaign
  function injectSettings() {
    if (!window.Session || !Session.isDM() || document.getElementById('book-import')) return;
    const panel = document.querySelector('#panel-settings .dm-only') || document.querySelector('#panel-settings .char-sheet');
    if (!panel) return;
    const box = document.createElement('div');
    box.id = 'book-import';
    box.innerHTML = `<div class="sidebar-title">Book data</div>
      <p style="font-size:15px;color:var(--c-muted);margin:.2rem 0 .5rem">Fights, setups and stat blocks for this campaign, kept only in your private campaign data (not in the public code). Import the book file once, e.g. <code>private/curse-of-strahd.json</code> (the whole book, Death House included). Importing again replaces it; your fights marked done stay marked.</p>
      <label class="btn-secondary" style="display:inline-block;cursor:pointer">Import book data…<input type="file" accept=".json,application/json" hidden></label>
      <span id="book-import-msg" style="margin-left:.6rem;font-size:15px;color:var(--c-muted)"></span>`;
    panel.appendChild(box);
    const msg = box.querySelector('#book-import-msg');
    const show = () => { msg.textContent = BookData.loaded() ? `Loaded: ${window.ENCOUNTERS.length} fights, ${Object.keys(window.MONSTERS).length} monsters.` : 'Not imported yet.'; };
    show();
    Session.on('book', show);
    box.querySelector('input').onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      BookData.importFile(f).then(r => { msg.textContent = `Imported ${r.encounters} fights and ${r.monsters} monsters.`; })
        .catch(err => { msg.textContent = 'Could not import: ' + err.message; });
      e.target.value = '';
    };
  }
  if (window.Session) Session.on('launch', () => setTimeout(injectSettings, 0));
})();
