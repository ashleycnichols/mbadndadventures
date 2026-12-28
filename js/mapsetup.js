// ============================================================
// MAP SETUP tab (DM): the side panel beside the map
//   Set up map: image, name and chapter, grid (line up + fine-tune), show to players, more
//   Creatures: search the book, your own monsters, saved pictures and the party; click one,
//              then click the map. Book fights on this map. Tokens on this map.
// Exposes window.MapSetup = { refresh }
// ============================================================
(function () {
  const $ = id => document.getElementById(id);
  const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isDM = () => typeof state !== 'undefined' && !!state.currentUser?.isDM;
  const OTHER = 'Other maps';
  let tab = 'setup';

  // ---------- tabs ----------
  function setTab(t) {
    tab = t;
    document.querySelectorAll('[data-mstab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.mstab === t)));
    const s = $('ms-pane-setup'), c = $('ms-pane-creatures');
    if (s) s.hidden = t !== 'setup';
    if (c) c.hidden = t !== 'creatures';
    if (t === 'creatures') renderCreatures();
  }

  // ---------- set up map ----------
  function groups() {
    const seen = [];
    (typeof mapsInBookOrder === 'function' ? mapsInBookOrder() : state.maps).forEach(m => { if (m.group && !seen.includes(m.group)) seen.push(m.group); });
    return seen;
  }
  function renderGroup() {
    const sel = $('ms-group'); if (!sel || document.activeElement === sel) return;
    const m = viewedMap();
    const cur = (m && m.group) || '';
    const opts = groups();
    if (cur && !opts.includes(cur)) opts.push(cur);
    const html = `<option value="">${OTHER}</option>${opts.map(g => `<option value="${h(g)}"${g === cur ? ' selected' : ''}>${h(g)}</option>`).join('')}<option value="__new">New chapter…</option>`;
    if (sel._html !== html) { sel._html = html; sel.innerHTML = html; }
    sel.value = cur;
    sel.disabled = !m;
  }
  function setGroup(v) {
    const m = viewedMap(); if (!m) return;
    if (v === '__new') {
      const name = (prompt('Name of the chapter, e.g. "Ch 6 · Old Bonegrinder"') || '').trim();
      if (!name) { renderGroup(); return; }
      v = name;
    }
    if (v) m.group = v; else delete m.group;
    // a map moved into a chapter goes after that chapter's other maps
    const inGroup = state.maps.filter(x => x !== m && (x.group || '') === v && x.order !== undefined);
    if (inGroup.length) m.order = Math.max(...inGroup.map(x => +x.order || 0)) + 0.5;
    save();
    $('ms-group')._html = null;
    renderGroup();
    renderMapTabs();
  }
  function renderSetup() {
    const m = viewedMap();
    const lab = $('ms-upload-label');
    if (lab) lab.textContent = m && (m.imgV || m.img) ? 'Replace map image' : 'Upload map image';
    renderGroup();
    const has = !!m && m.showGrid !== false;
    const cb = $('ms-hasgrid'); if (cb) { cb.checked = has; cb.disabled = !m; }
    const tools = $('ms-gridtools'); if (tools) tools.hidden = !has;
    const gs = $('ms-gsize'); if (gs) gs.textContent = (+mapGridSize()).toFixed(2).replace(/\.?0+$/, '') + ' px';
    const al = $('ms-align');
    if (al) {
      const on = typeof mv !== 'undefined' && mv.align;
      al.textContent = on ? 'Stop lining up' : 'Line up grid';
      al.onclick = on ? () => mvStopGridAlign() : () => mvStartGridAlign();
      al.classList.toggle('on', !!on);
    }
  }

  // ---------- creatures ----------
  function monsters() {
    let list = null;
    try { if (window.Workshop && typeof Workshop.allMonsters === 'function') list = Workshop.allMonsters(); } catch (e) { /* ignore */ }
    if (!list || !Object.keys(list).length) list = window.MONSTERS || {};
    return (Array.isArray(list) ? list : Object.values(list)).filter(m => m && m.name);
  }
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function results(q) {
    q = norm(q).trim();
    const out = [];
    const chars = state.characters || [];
    const lib = state.tokenLibrary || [];
    if (!q) {
      chars.forEach(c => out.push({ kind: 'pc', id: c.id, name: c.name, img: c.portrait, sub: 'Party' }));
      return out;
    }
    const score = n => { n = norm(n); return n.startsWith(q) ? 0 : n.split(/[\s(,-]+/).some(w => w.startsWith(q)) ? 1 : n.includes(q) ? 2 : -1; };
    chars.forEach(c => { const s = score(c.name); if (s >= 0) out.push({ s, kind: 'pc', id: c.id, name: c.name, img: c.portrait, sub: 'Party' }); });
    monsters().forEach(m => {
      const s = score(m.name); if (s < 0) return;
      const bits = [m.cr !== undefined && m.cr !== '' ? 'CR ' + m.cr : '', m.size && m.size !== 'Medium' ? m.size : '', m.type || ''].filter(Boolean);
      out.push({ s: s + 0.1, kind: 'mon', id: m.id, name: m.name, img: m.img, sub: bits.join(' · ') });
    });
    lib.forEach(l => { const s = score(l.name); if (s >= 0) out.push({ s: s + 0.2, kind: 'lib', id: l.id, name: l.name, img: l.img, sub: 'Saved picture' }); });
    return out.sort((a, b) => a.s - b.s || a.name.localeCompare(b.name)).slice(0, 40);
  }
  function thumb(r) {
    return r.img ? `<img src="${h(r.img)}" alt="">` : `<span>${h((r.name || '?').charAt(0))}</span>`;
  }
  function renderResults() {
    const box = $('ms-results'); if (!box) return;
    const q = ($('ms-search') || {}).value || '';
    const list = results(q);
    const onMap = new Set((mapState.tokens || []).map(t => t.charId).filter(Boolean));
    let html = '';
    if (!q.trim()) {
      const missing = (state.characters || []).filter(c => !onMap.has(c.id)).length;
      html += `<div class="ms-res-head"><span>The party</span>${(state.characters || []).length ? `<button type="button" class="ms-link" data-party ${missing ? '' : 'disabled'}>${missing ? 'Add the whole party' : 'All on the map'}</button>` : ''}</div>`;
    }
    html += list.map(r => {
      const placed = r.kind === 'pc' && onMap.has(r.id);
      return `<button type="button" class="ms-res" data-kind="${r.kind}" data-id="${h(r.id)}" ${placed ? 'disabled' : ''} title="${placed ? 'Already on this map' : 'Click, then click the map to place'}">
        <span class="ms-thumb">${thumb(r)}</span><span class="ms-res-t"><b>${h(r.name)}</b><small>${h(placed ? 'On the map' : r.sub)}</small></span></button>`;
    }).join('');
    if (!list.length && q.trim()) html += `<p class="ms-empty">Nothing called "${h(q)}". Try another word, or make a token by hand below.</p>`;
    if (!q.trim()) html += `<p class="ms-empty">Type a name to find any monster from the book or your own.</p>`;
    box.innerHTML = html;
  }
  function pick(kind, id) {
    if (!viewedMap()) { showLimitWarning('Add a map first.'); return; }
    if (!mapImage) { showLimitWarning('Upload the map image first.'); return; }
    if (typeof mv !== 'undefined' && mv.align) mvStopGridAlign();
    const n = quickQty(), hidden = quickHidden();
    let creatures;
    if (kind === 'mon') creatures = [{ monsterId: id, count: n }];
    else if (kind === 'pc') {
      const c = (state.characters || []).find(x => x.id === id); if (!c) return;
      creatures = [{ name: c.name, type: 'player', img: c.portrait || null, charId: c.id, count: 1, hidden: false }];
    } else {
      const l = (state.tokenLibrary || []).find(x => x.id === id); if (!l) return;
      creatures = [{ name: l.name, type: l.type || 'monster', img: l.img, count: n }];
    }
    const opts = kind === 'pc' ? { hidden: false } : { hidden };
    MapView.placeSetup(creatures, opts).then(() => renderCreatures());
  }

  function renderFights() {
    const box = $('ms-fights'); if (!box) return;
    const m = viewedMap();
    const list = m && window.Desk && typeof Desk.fightsOn === 'function' ? Desk.fightsOn(m.id) : [];
    if (!list.length) { box.innerHTML = ''; return; }
    box.innerHTML = `<h4 class="ms-h4">Book fights on this map</h4>` + list.map(f => `
      <div class="ms-fight${f.done ? ' done' : ''}">
        <div class="ms-fight-t"><b>${h(f.num ? f.num + ' · ' : '')}${h(f.name)}</b><small>${f.count} creature${f.count === 1 ? '' : 's'}${f.running && f.running < f.count ? ` (${f.running} fight, ${f.count - f.running} spare)` : ''}${f.done ? ' · done' : ''}</small></div>
        <button type="button" class="ms-btn" data-fight="${h(f.id)}" title="Place this fight's creatures, hidden, and fill the combat tracker">Load setup</button>
      </div>`).join('');
  }

  function renderCreatures() {
    if (tab !== 'creatures') return;
    renderResults();
    renderFights();
  }

  // ---------- wiring ----------
  function wire() {
    const root = $('dm-map-section'); if (!root || root._wired) return;
    root._wired = true;
    root.addEventListener('click', e => {
      const t = e.target.closest('[data-mstab]'); if (t) { setTab(t.dataset.mstab); return; }
      const r = e.target.closest('.ms-res'); if (r && !r.disabled) { pick(r.dataset.kind, r.dataset.id); return; }
      if (e.target.closest('[data-party]')) { generatePlayerTokens(); renderCreatures(); return; }
      const f = e.target.closest('[data-fight]');
      if (f && window.Desk) { Desk.loadSetup(f.dataset.fight, { here: true }); return; }
    });
    root.addEventListener('keydown', e => {
      const t = e.target.closest('[data-mstab]'); if (!t || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      const next = t.dataset.mstab === 'setup' ? 'creatures' : 'setup';
      setTab(next); root.querySelector(`[data-mstab="${next}"]`).focus(); e.preventDefault();
    });
    const sel = $('ms-group'); if (sel) sel.addEventListener('change', () => setGroup(sel.value));
    const q = $('ms-search'); if (q) q.addEventListener('input', renderResults);

    // drop an image file onto the map (only on this tab)
    const area = document.querySelector('#panel-map .map-container');
    if (area) {
      const has = e => [...(e.dataTransfer?.types || [])].includes('Files');
      area.addEventListener('dragover', e => { if (!isDM() || !has(e)) return; e.preventDefault(); area.classList.add('ms-dropping'); });
      area.addEventListener('dragleave', e => { if (!area.contains(e.relatedTarget)) area.classList.remove('ms-dropping'); });
      area.addEventListener('drop', e => {
        area.classList.remove('ms-dropping');
        if (!isDM() || !has(e)) return;
        e.preventDefault();
        const file = e.dataTransfer.files[0];
        if (file) loadMapFile(file);
      });
    }
  }

  function refresh() {
    if (!isDM()) return;
    wire();
    renderSetup();
    renderCreatures();
  }

  // the map module calls redrawMap -> renderTokenList on every change; follow it cheaply
  let queued = false;
  function soon() { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; refresh(); }); }
  const origList = window.renderTokenList;
  if (typeof origList === 'function') window.renderTokenList = function () { const r = origList.apply(this, arguments); soon(); return r; };
  const origTabs = window.renderMapTabs;
  if (typeof origTabs === 'function') window.renderMapTabs = function () { const r = origTabs.apply(this, arguments); soon(); return r; };
  if (window.Session && Session.on) { try { Session.on('book', soon); Session.on('dm', soon); } catch (e) { /* ignore */ } }

  window.MapSetup = { refresh, setTab };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', soon); else soon();
})();
