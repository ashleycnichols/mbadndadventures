// ============================================================
// TABLE: the live session screen (see docs/rework/CONTRACT.md, Table row)
// Renders #table-root: top bar, turn order medallions, video seats down both
// sides, the map mount (#tbl-map) and the curved HUD at the bottom
// (player: hand or sheet strip; DM: book-setup tray).
// Every call into another module is guarded so the table works on its own.
// ============================================================
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const S = () => window.Session;
  const st = () => (typeof state !== 'undefined' ? state : { characters: [], maps: [] });
  const fn = name => (typeof window[name] === 'function' ? window[name] : null);
  const tryv = (f, dflt) => { try { const v = f(); return v === undefined ? dflt : v; } catch (e) { return dflt; } };
  const PRESENCE_MAX_AGE = 3 * 60 * 1000;

  const ICON = {
    map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    laptop: '<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M3 19h18"/>',
    swords: '<path d="M4 4l10 10M4 4h4M4 4v4M20 4L10 14M20 4h-4M20 4v4M7 17l-3 3M17 17l3 3M6 15l3 3M18 15l-3 3"/>',
    next: '<path d="M6 5l8 7-8 7z"/><path d="M18 5v14"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    reset: '<path d="M4 4v6h6"/><path d="M5 15a8 8 0 1 0 2-8L4 10"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chev: '<path d="M6 9l6 6 6-6"/>',
  };
  const ic = k => `<svg class="tbl-ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[k] || k || ''}</svg>`;

  let root = null, built = false, launched = false;
  const ui = { handFor: null, lastTurnKey: undefined, hudSig: '', dealSig: '', pick: [], pickerOpen: false, pickerDismissed: false };
  const seatEls = new Map();   // seat key -> element (never rebuilt, video lives inside)

  // ---------- data helpers ----------
  const isDM = () => !!(S() && S().isDM());
  const chars = () => st().characters || [];
  const charById = id => (S() ? S().char(id) : chars().find(c => c.id === id));
  const colorOf = id => (S() ? S().colorOf(id) : 'var(--c-bronze-hi)');
  const activeMap = () => (st().maps || []).find(m => m.id === st().activeMapId) || null;
  const asList = v => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : []).filter(Boolean);
  const combat = () => { const c = S() ? S().combat() : { on: false, order: [] }; return { ...c, order: asList(c.order) }; };
  const currentEntry = () => { const c = combat(); return c.on && c.order.length ? c.order[(c.turn || 0) % c.order.length] : null; };
  const isTurnOf = id => { const e = currentEntry(); return !!e && e.kind === 'pc' && e.charId === id; };
  const myIds = () => (S() ? S().myCharIds() : []).filter(id => charById(id));
  const usedOf = id => (S() ? S().used(id) : { action: false, bonus: false, reaction: false, moved: 0 });
  const isDown = c => !!c && (+c.currentHp || 0) <= 0;
  const initials = name => {
    const s = String(name || '?').trim();
    const num = (s.match(/(\d+)\s*$/) || [])[1];
    const words = s.replace(/\d+\s*$/, '').trim().split(/\s+/).filter(Boolean);
    if (num) return (words[0] || '?')[0].toUpperCase() + num;
    return words.length > 1 ? (words[0][0] + words[1][0]).toUpperCase() : s.slice(0, 2);
  };
  const className = c => {
    const list = typeof CLASSES !== 'undefined' ? CLASSES : [];
    const k = String(c?.class || '').toLowerCase();
    const cl = list.find(x => x.id === k || String(x.name).toLowerCase() === k);
    return cl?.name || c?.class || '';
  };
  const raceName = c => {
    const list = typeof RACES !== 'undefined' ? RACES : [];
    const k = String(c?.race || '').toLowerCase();
    return list.find(x => x.id === k || String(x.name).toLowerCase() === k)?.name || c?.race || '';
  };
  const mod = (c, ab) => (fn('abilityMod') ? abilityMod(c, ab) : Math.floor(((c?.stats?.[ab] || 10) - 10) / 2));
  const fm = n => (n >= 0 ? '+' : '') + n;
  const acOf = c => tryv(() => (fn('calcAC') ? calcAC(c) : c.ac || 10), c.ac || 10);
  const spellDC = c => tryv(() => {
    const cls = fn('casterClass') ? casterClass(c) : null;
    if (!cls?.spellcaster && !cls?.statHp) return null;
    if (fn('spellSaveDC')) return spellSaveDC(c); // includes item bonuses (Rod of the Pact Keeper etc.)
    return 8 + (Math.ceil((c.level || 1) / 4) + 1) + (cls.statHp ? mod(c, cls.statHp) : 0);
  }, null);
  const spellNames = c => tryv(() => {
    const ids = fn('allSpellIds') ? allSpellIds(c) : (c.spells || []);
    const list = typeof SPELLS !== 'undefined' ? SPELLS : [];
    return ids.map(id => list.find(s => s.id === id || s.name === id)?.name || id);
  }, c.spells || []);

  // Laptop clocks differ, so freshness is judged by when an entry (or a new 'at' from it) arrived
  // here, never by comparing its 'at' with this laptop's clock. Each laptop re-announces every minute.
  const presSeen = {};   // clientId -> { at, seen (local Date.now() when that 'at' arrived) }
  function notePresence() {
    const now = Date.now();
    asList(S() && S().get('presence')).forEach(p => {
      if (!p.clientId) return;
      const r = presSeen[p.clientId];
      if (r && r.at === p.at) return;
      // First sight of an entry that looks very old (a laptop that closed without saying goodbye): offline
      const leftover = !r && p.at && now - p.at > 30 * 60 * 1000;
      presSeen[p.clientId] = { at: p.at, seen: leftover ? -Infinity : now };
    });
  }
  function onlinePresence() {
    notePresence();
    const now = Date.now();
    const me = S().me();
    const list = asList(S().get('presence')).filter(p => p.clientId && p.clientId !== me.clientId && now - ((presSeen[p.clientId] || {}).seen ?? -Infinity) < PRESENCE_MAX_AGE);
    if (!S().isDeskWindow) list.push({ ...me, at: now });
    return list;
  }

  // Seats: DM + one per online laptop + "not connected" players who own characters
  function seatModel() {
    const me = S().me();
    const pres = onlinePresence();
    const dmP = pres.find(p => p.isDM);
    const dmSeat = { key: dmP ? dmP.clientId : 'dm-seat', isDM: true, online: !!dmP, name: 'The DM', charIds: [], mine: me.isDM };
    const covered = new Set();
    const online = pres.filter(p => !p.isDM).map(p => {
      const ids = asList(p.charIds).filter(id => charById(id));
      ids.forEach(id => covered.add(id));
      return { key: p.clientId, online: true, name: p.name || 'Player', charIds: ids, mine: p.clientId === me.clientId };
    });
    const onlineNames = new Set(online.filter(s => !s.charIds.length).map(s => String(s.name).toLowerCase()));
    const offByPlayer = {};
    chars().forEach(c => {
      if (covered.has(c.id)) return;
      const who = String(c.player || c.name || '').trim();
      if (onlineNames.has(who.toLowerCase())) return;
      (offByPlayer[who.toLowerCase()] = offByPlayer[who.toLowerCase()] || { key: 'off-' + who.toLowerCase().replace(/[^a-z0-9]+/g, '-'), online: false, name: who, charIds: [] }).charIds.push(c.id);
    });
    const off = Object.values(offByPlayer).map(s => ({ ...s, charIds: s.charIds.slice(0, 2) }));
    const byName = (a, b) => String(a.name).localeCompare(String(b.name));
    const others = online.filter(s => !s.mine).sort(byName).concat(off.sort(byName));
    const mine = online.filter(s => s.mine);
    return me.isDM ? others.concat(dmSeat) : [dmSeat, ...mine, ...others];
  }

  // ---------- build the shell once ----------
  function ensure() {
    root = root || document.getElementById('table-root');
    if (!root || !S() || !st().currentUser) return false;
    if (built && root.querySelector('#tbl')) return true;
    root.innerHTML = `<div class="tbl" id="tbl">
      <header class="tbl-top">
        <span class="tbl-brand" id="tbl-brand"></span><span class="tbl-place" id="tbl-place"></span>
        <span class="tbl-grow"></span><div class="tbl-btns" id="tbl-btns"></div>
      </header>
      <div class="tbl-deal" id="tbl-deal" aria-label="Turn order"></div>
      <div class="tbl-table">
        <div class="tbl-side" id="tbl-left"></div>
        <div class="tbl-map" id="tbl-map"></div>
        <div class="tbl-side" id="tbl-right"></div>
      </div>
      <div class="tbl-hud" id="tbl-hud"></div>
      <div class="tbl-scrim" id="tbl-picker" hidden></div>
    </div>`;
    seatEls.clear(); ui.hudSig = ''; ui.dealSig = ''; ui.topHtml = ''; ui.placeHtml = '';
    built = true;
    wireShell();
    watchMapSize();
    return true;
  }

  function wireShell() {
    $('#tbl-btns', root).addEventListener('click', onTopClick);
    $('#tbl-place', root).addEventListener('click', onTopClick);
    $('#tbl-deal', root).addEventListener('click', e => {
      if (e.target.closest('[data-act="next"]')) window.Desk && typeof Desk.nextTurn === 'function' && Desk.nextTurn();
    });
    $('#tbl-hud', root).addEventListener('click', onHudClick);
    $('#tbl-hud', root).addEventListener('submit', onHudSubmit);
    $('#tbl-picker', root).addEventListener('click', onPickerClick);
  }

  // ---------- top bar ----------
  function renderTop() {
    const brand = (typeof campaignInfo !== 'undefined' && campaignInfo?.name) || 'The Chronicler';
    $('#tbl-brand', root).textContent = brand;
    const m = activeMap();
    const place = $('#tbl-place', root);
    const placeHtml = isDM()
      ? `<button class="tbl-btn tbl-mapbtn" data-act="map" title="Change the map players see">${ic('map')}<span>Players see: <b>${esc(m ? m.name : 'no map')}</b></span>${ic('chev')}</button>`
      : (m ? `<b>${esc(m.name)}</b>` : '<span class="tbl-faint">No map shown yet</span>');
    if (placeHtml !== ui.placeHtml) { ui.placeHtml = placeHtml; place.innerHTML = placeHtml; }
    const btns = [];
    if (!isDM()) {
      const ids = myIds();
      const who = ids.length ? ids.map(id => `<i class="tbl-dot" style="background:${colorOf(id)}"></i>${esc(charById(id).name)}`).join(', ') : 'choose';
      btns.push(`<button class="tbl-btn" data-act="who" title="Change who plays at this laptop">${ic('laptop')}<span>At this laptop: ${who}</span></button>`);
    }
    const extra = S().topButtons('table');
    extra.forEach(b => {
      const label = typeof b.label === 'function' ? tryv(() => b.label(), '') : b.label;
      const badge = typeof b.badge === 'function' ? tryv(() => b.badge(), null) : null;
      btns.push(`<button class="tbl-btn ${badge ? 'lit' : ''}" data-tb="${esc(b.id)}" ${b.title ? `title="${esc(b.title)}"` : ''} ${label ? '' : `aria-label="${esc(b.id)}"`}>${b.icon ? ic(b.icon) : ''}${label ? `<span>${esc(label)}</span>` : ''}${badge ? `<span class="tbl-badge">${badge === true ? '' : esc(badge)}</span>` : ''}</button>`);
    });
    if (isDM()) {
      const on = combat().on;
      btns.unshift(`<button class="tbl-switch" role="switch" aria-checked="${on}" data-act="combat" title="${on ? 'End combat' : 'Start combat: players get the turn order and their hand'}"><span class="tbl-knob"></span>Combat</button>`);
      if (!S().isDeskWindow) btns.push(`<button class="tbl-btn" data-act="desk" title="Open the DM desk in a second window">${ic('monitor')}<span>Open desk window</span></button>`);
    }
    if (S().isLive && !S().isLive()) btns.unshift('<span class="tbl-faint tbl-connecting" role="status">Connecting…</span>');
    // Only touch the DOM when something changed, so a click or focus on a top button survives
    const html = btns.join('');
    if (html !== ui.topHtml) { ui.topHtml = html; $('#tbl-btns', root).innerHTML = html; }
  }

  function onTopClick(e) {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tb) {
      const def = S().topButtons('table').find(x => x.id === b.dataset.tb);
      if (def && typeof def.onClick === 'function') def.onClick(e, b);
      return;
    }
    const act = b.dataset.act;
    if (act === 'who') openPicker(true);
    else if (act === 'desk') S().openDeskWindow();
    else if (act === 'map') {
      if (window.Desk && typeof Desk.openMapPicker === 'function') Desk.openMapPicker(b);
      else if (fn('showPanel')) showPanel('map');
    } else if (act === 'combat') toggleCombat();
  }

  function toggleCombat() {
    const c = combat();
    const D = window.Desk;
    if (c.on) {
      if (D && typeof D.endCombat === 'function') D.endCombat();
      else S().set('combat', { ...c, on: false });
    } else if (D && typeof D.startCombat === 'function') {
      D.startCombat();
    } else {
      // No desk loaded: a plain order of the party plus the visible foes on the map
      const m = activeMap();
      const order = chars().map(ch => ({ key: ch.id, kind: 'pc', charId: ch.id, name: ch.name, color: colorOf(ch.id) }))
        .concat(asList(m?.tokens).filter(t => !t.charId && !t.hidden && t.type !== 'player').map(t => ({ key: t.id, kind: 'npc', tokenId: t.id, name: t.name })));
      S().set('combat', { on: true, round: 1, turn: 0, order });
    }
  }

  // ---------- turn order ----------
  function renderDeal() {
    const el = $('#tbl-deal', root);
    const c = combat();
    const dmC = isDM() ? (S().get('dm')?.tracker?.combatants || {}) : {};
    const sig = JSON.stringify([c.on, c.round, c.turn, c.order, isDM() ? dmC : 0, c.order.map(o => o.charId ? [charById(o.charId)?.currentHp, charById(o.charId)?.portrait ? 1 : 0] : 0), !!(window.Desk && Desk.nextTurn)]);
    if (sig === ui.dealSig) return;
    ui.dealSig = sig;
    if (!c.on || !c.order.length) { el.classList.add('off'); el.innerHTML = ''; return; }
    el.classList.remove('off');
    const cur = (c.turn || 0) % c.order.length;
    const curName = c.order[cur]?.name || '';
    const items = c.order.map((o, i) => {
      const ch = o.charId ? charById(o.charId) : null;
      const color = o.kind === 'pc' ? (o.charId ? colorOf(o.charId) : o.color || 'var(--c-bronze-hi)') : (o.color || 'var(--c-foe)');
      const img = o.img || ch?.portrait;
      const down = (o.kind === 'pc' && isDown(ch));
      const init = isDM() ? (Object.values(dmC).find(x => x && x.key === o.key) || dmC[o.key])?.init : null;
      const label = `${o.name}${i === cur ? ', taking their turn' : ''}${o.out ? ', out of the fight' : down ? ', down' : ''}`;
      return `<li class="tbl-tc ${i === cur ? 'on' : ''} ${o.out ? 'out' : ''} ${down ? 'down' : ''}" style="--c:${esc(color)}" aria-label="${esc(label)}">
        ${init != null && init !== '' ? `<span class="tbl-init" title="Initiative (only you see this)">${esc(init)}</span>` : ''}
        <span class="tbl-m">${img ? `<img src="${esc(img)}" alt="">` : `<span>${esc(initials(o.name))}</span>`}</span>
        <span class="tbl-tn">${esc(o.name)}</span></li>`;
    }).join('');
    const next = isDM() && window.Desk && typeof Desk.nextTurn === 'function'
      ? `<button class="tbl-btn tbl-next" data-act="next">${ic('next')}<span>Next turn</span></button>` : '';
    el.innerHTML = `<div class="tbl-round">Round ${esc(c.round || 1)}<small>${esc(curName)}'s turn</small></div><ol class="tbl-order">${items}</ol>${next}`;
  }

  // ---------- seats ----------
  function renderSeats() {
    const left = $('#tbl-left', root), right = $('#tbl-right', root);
    const model = seatModel();
    const split = Math.ceil(model.length / 2);
    const cur = currentEntry();
    const keep = new Set();
    model.forEach((s, i) => {
      keep.add(s.key);
      let el = seatEls.get(s.key);
      if (!el) {
        el = document.createElement('section');
        el.className = 'tbl-seat';
        el.dataset.seat = s.key;
        el.innerHTML = `<div class="seat-video" data-video-key="${esc(s.key)}"></div><span class="tbl-ribbon" hidden></span><div class="tbl-plates"></div>`;
        seatEls.set(s.key, el);
      }
      updateSeat(el, s, cur);
      const side = i < split ? left : right;
      const idx = i < split ? i : i - split;
      if (side.children[idx] !== el) side.insertBefore(el, side.children[idx] || null);
    });
    seatEls.forEach((el, key) => { if (!keep.has(key)) { el.remove(); seatEls.delete(key); } });
    // Video attaches each participant's <video> into the matching seat (cheap to call again)
    window.Video && typeof Video.fillSeats === 'function' && tryv(() => Video.fillSeats(root));
  }

  function updateSeat(el, s, cur) {
    const vid = el.querySelector('.seat-video');
    vid.dataset.videoName = s.name;
    vid.dataset.videoChars = s.charIds.join(',');
    const turnChar = cur && cur.kind === 'pc' ? cur.charId : null;
    const live = s.isDM ? !!(cur && cur.kind !== 'pc') : !!(turnChar && s.charIds.includes(turnChar));
    const cs = s.charIds.map(charById).filter(Boolean);
    const allDown = cs.length && cs.every(isDown);
    el.classList.toggle('on', live);
    el.classList.toggle('down', !!allDown && !live);
    el.classList.toggle('offline', !s.online);
    el.classList.toggle('mine', !!s.mine);
    el.classList.toggle('pair', cs.length > 1);
    el.setAttribute('aria-label', s.isDM ? 'The DM' : (cs.map(c => c.name).join(' and ') || s.name) + (s.online ? '' : ', not connected'));
    const rib = el.querySelector('.tbl-ribbon');
    if (live) {
      rib.hidden = false;
      rib.textContent = s.mine ? (cs.length > 1 ? (charById(turnChar)?.name || '') + "'s turn" : 'Your turn') : 'Their turn';
    } else rib.hidden = true;

    let html;
    if (s.isDM) {
      html = `<div class="tbl-plate"><div class="tbl-row"><b>The DM</b></div><div class="tbl-sub">Dungeon Master${s.online ? '' : ' · not connected'}</div></div>`;
    } else if (!cs.length) {
      html = `<div class="tbl-plate"><div class="tbl-row"><b>${esc(s.name)}</b></div><div class="tbl-sub">Choosing a character…</div></div>`;
    } else {
      html = cs.map(c => {
        const down = isDown(c);
        const pct = Math.max(0, Math.min(100, Math.round((+c.currentHp || 0) / (+c.maxHp || 1) * 100)));
        const ds = c.deathSaves || {};
        const plural = (n, w) => `${n || 0} ${w}${(n || 0) === 1 ? '' : 'es'}`;
        const hp = down ? '<span class="tbl-down">Down</span>' : `<span>${+c.currentHp || 0} / ${+c.maxHp || 0}${c.tempHp > 0 ? ` <small class="tbl-temp">+${+c.tempHp}</small>` : ''}</span>`;
        const sub = down ? `<div class="tbl-sub">Death saves: ${plural(ds.success, 'success')}, ${ds.fail || 0} fail${(ds.fail || 0) === 1 ? '' : 's'}</div>`
          : `<div class="tbl-hpbar" role="img" aria-label="${pct}% health"><i style="width:${pct}%"></i></div>`;
        const you = s.mine && cs.length === 1 && !isDM() ? ' <span class="tbl-faint">(you)</span>' : '';
        return `<div class="tbl-plate ${down ? 'down' : ''} ${turnChar === c.id ? 'now' : ''}"><div class="tbl-row"><b><i class="tbl-dot" style="background:${colorOf(c.id)}"></i>${esc(c.name)}${you}</b>${hp}</div>${sub}</div>`;
      }).join('') + (s.online ? '' : `<div class="tbl-sub tbl-offnote">${esc(s.name)} · not connected</div>`);
    }
    const plates = el.querySelector('.tbl-plates');
    if (plates.innerHTML !== html) plates.innerHTML = html;
  }

  // ---------- HUD ----------
  function pickHandFor() {
    const ids = myIds();
    if (!ids.length) { ui.handFor = null; return null; }
    const e = currentEntry();
    const key = e ? e.key + '|' + (combat().round || 0) : null;
    if (key !== ui.lastTurnKey) {   // follow the turn only when it changes, so the tabs still work
      ui.lastTurnKey = key;
      if (e && e.kind === 'pc' && ids.includes(e.charId)) ui.handFor = e.charId;
    }
    if (!ids.includes(ui.handFor)) ui.handFor = ids[0];
    return ui.handFor;
  }

  function renderHUD() {
    const hud = $('#tbl-hud', root);
    if (isDM()) return renderTray(hud);
    const ids = myIds();
    const who = pickHandFor();
    const c = combat();
    const ch = who ? charById(who) : null;
    const rolls = S().get('initRolls') || {};
    const sig = JSON.stringify([ids, who, c.on, c.on ? [c.round, c.turn, c.order] : 0, ids.map(charById), ids.map(usedOf), ids.map(id => rolls[id] ?? null), !!window.Hand]);
    if (sig === ui.hudSig) return;
    // keep anything half-typed in the initiative boxes
    const typed = {};
    $$('input[data-init]', hud).forEach(i => { typed[i.dataset.init] = i.value; });
    const focused = document.activeElement && hud.contains(document.activeElement) ? document.activeElement.dataset.init || document.activeElement.dataset.tab : null;
    ui.hudSig = sig;
    hud.className = 'tbl-hud';
    if (!ch) {
      hud.classList.add('empty');
      hud.innerHTML = `<div class="tbl-hud-msg"><p>Pick the character${chars().length > 1 ? 's' : ''} played at this laptop to see your hand and sheet here.</p><button class="tbl-btn primary" data-act="who">Choose who's at this laptop</button></div>`;
      return;
    }
    const tabs = ids.length > 1 ? `<div class="tbl-tabs" role="tablist" aria-label="Whose hand">${ids.map(id =>
      `<button role="tab" data-tab="${id}" aria-selected="${id === who}"><i class="tbl-dot" style="background:${colorOf(id)}"></i>${esc(charById(id).name)}</button>`).join('')}</div>` : '';
    if (c.on) {
      const turn = isTurnOf(who);
      const e = currentEntry();
      const heading = turn ? (ids.length > 1 ? `${ch.name}'s turn` : 'Your turn') : `Waiting · ${e ? e.name : ''}'s turn`;
      const used = usedOf(who);
      const H = window.Hand;
      const econ = H && typeof H.economyHTML === 'function' ? tryv(() => H.economyHTML(ch, used, turn), '') : econFallback(used, turn);
      const stats = H && typeof H.statsHTML === 'function' ? tryv(() => H.statsHTML(ch), '') : statsFallback(ch);
      const need = ids.filter(id => rolls[id] == null || rolls[id] === '');
      const init = need.length ? `<form class="tbl-initask" aria-label="Roll initiative">
          <span class="tbl-initlabel">Roll initiative<small>type your total</small></span>
          ${need.map(id => `<label><span ${need.length > 1 || ids.length > 1 ? '' : 'class="tbl-sr"'}>${esc(charById(id).name)}</span><input type="number" inputmode="numeric" data-init="${id}" min="-5" max="50" required aria-label="Initiative total for ${esc(charById(id).name)}" value="${esc(typed[id] || '')}"></label>`).join('')}
          <button class="tbl-btn primary" type="submit">OK</button></form>` : '';
      hud.classList.add('combat');
      hud.innerHTML = `<div class="tbl-hud-l">${tabs}<h2 class="tbl-head ${turn ? 'fire' : ''}">${esc(heading)}</h2><div class="tbl-econ">${econ}</div></div>
        <div class="tbl-hud-m"><div class="tbl-hand" id="tbl-hand"></div>${init}</div>
        <div class="tbl-hud-r">${bagBtn(ch)}${stats}</div>`;
      // Hand.economyHTML brings its own heading; the table's heading (with "Waiting ·") wins
      $$('.tbl-econ h2', hud).forEach(h => h.remove());
      const handEl = $('#tbl-hand', hud);
      if (H && typeof H.render === 'function') {
        tryv(() => H.render(handEl, {
          char: ch, isTurn: turn, used,
          onMarkUsed: cost => { if (cost) S().setUsed(who, { [cost]: true }); },
          onUndo: cost => { if (cost) S().setUsed(who, { [cost]: false }); },
          onPlaceArea: card => window.MapView && typeof MapView.placeArea === 'function' && card && card.area && MapView.placeArea(card.area),
        }));
      } else handEl.innerHTML = '<p class="tbl-ph">Your action cards appear here.</p>';
    } else {
      hud.classList.add('explore');
      hud.innerHTML = `<div class="tbl-hud-l">${tabs}<h2 class="tbl-head">${esc(ch.name)}</h2><div class="tbl-sub">${esc([raceName(ch), className(ch) + ' ' + (ch.level || 1)].filter(x => x.trim()).join(' · '))}</div>${bagBtn(ch)}</div>
        ${sheetStrip(ch)}`;
    }
    if (focused) { const f = hud.querySelector(`[data-init="${focused}"],[data-tab="${focused}"]`); if (f) f.focus(); }
  }

  function econFallback(used, turn) {
    const row = (k, label, cls) => {
      const off = used[k] || (!turn && k !== 'reaction');
      return `<div class="tbl-res ${used[k] ? 'used' : ''}"><i class="${cls} ${off ? '' : 'f'}"></i><span>${label}</span><small>${used[k] ? 'used' : off ? 'on your turn' : 'ready'}</small></div>`;
    };
    return row('action', 'Action', 'act') + row('bonus', 'Bonus', 'bonus') + row('reaction', 'Reaction', 'react') + (used.moved ? `<div class="tbl-sub">Moved ${+used.moved} ft</div>` : '');
  }

  function statsFallback(ch) {
    const dc = spellDC(ch);
    return `<h3>${esc(ch.name)}</h3><div class="tbl-sub">${esc(className(ch))} ${ch.level || 1} · AC ${acOf(ch)}${dc ? ' · DC ' + dc : ''}</div>`;
  }

  function sheetStrip(ch) {
    const abs = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
    const abil = abs.map(a => `<div class="tbl-ab"><small>${a.toUpperCase()}</small><b>${fm(mod(ch, a))}</b><span>${ch.stats?.[a] ?? 10}</span></div>`).join('');
    const skillList = typeof SKILL_LIST !== 'undefined' ? SKILL_LIST : [];
    const prof = fn('isSkillProficient') ? skillList.filter(s => tryv(() => isSkillProficient(ch, s.name), false)).map(s => s.name) : [];
    if (!prof.includes('Perception')) prof.push('Perception');
    const skBonus = n => tryv(() => (fn('skillBonus') ? skillBonus(ch, n) : 0), 0);
    const saves = abs.filter(a => tryv(() => (fn('isSaveProficient') ? isSaveProficient(ch, a) : false), false));
    const saveTxt = saves.length ? `<span class="tbl-saves">Saves: ${saves.map(a => `<b>${a[0].toUpperCase() + a.slice(1)}</b> ${fm(tryv(() => saveBonus(ch, a), mod(ch, a)))}`).join(' · ')}</span>` : '';
    const sp = spellNames(ch);
    const speed = tryv(() => (fn('raceSpeedText') ? raceSpeedText(ch) : '30 ft'), '30 ft');
    const pp = tryv(() => (fn('passivePerception') ? passivePerception(ch) : 10 + mod(ch, 'wis')), 10);
    const ini = tryv(() => (fn('initiativeBonus') ? initiativeBonus(ch) : mod(ch, 'dex')), 0);
    const dc = spellDC(ch);
    const down = isDown(ch);
    return `<div class="tbl-strip">
        <div class="tbl-abil" aria-label="Ability modifiers">${abil}</div>
        <div class="tbl-skills"><div class="tbl-sklist">${prof.map(n => `<span><b>${esc(n)}</b> ${fm(skBonus(n))}</span>`).join('')}${saveTxt}</div>
          ${sp.length ? `<div class="tbl-spells"><b>Spells</b> ${sp.map(esc).join(', ')}</div>` : ''}</div>
      </div>
      <div class="tbl-hud-r tbl-quick"><b class="${down ? 'tbl-down' : ''}">${down ? 'Down · 0' : +ch.currentHp || 0} / ${+ch.maxHp || 0} HP</b>
        <span>AC ${acOf(ch)} · Speed ${esc(speed)} · Init ${fm(ini)}</span><span>Passive Perception ${pp}${dc ? ' · Spell DC ' + dc : ''}</span></div>`;
  }

  // DM: the book-setup tray
  function trayModel() {
    const dm = S().get('dm') || {};
    const tracker = dm.tracker || {};
    const encs = asList(window.ENCOUNTERS);
    const enc = encs.find(e => e.id === tracker.encounterId) || null;
    const m = activeMap();
    const tokens = asList(m?.tokens);
    const tokById = id => tokens.find(t => t.id === id);
    let list = asList(tracker.combatants).filter(c => c.kind === 'npc').map(c => {
      const t = c.tokenId ? tokById(c.tokenId) : null;
      const status = c.spare ? 'spare' : t ? (t.hidden ? 'hidden' : 'on map') : c.hidden ? 'hidden' : 'not placed';
      return { key: c.key, name: c.name, tokenId: t ? t.id : null, status };
    });
    if (!list.length) list = tokens.filter(t => !t.charId && t.type !== 'player').map(t => ({ key: t.id, name: t.name, tokenId: t.id, status: t.hidden ? 'hidden' : 'on map' }));
    const bookCount = enc ? asList(enc.creatures).reduce((n, c) => n + (+c.count || 1), 0) : 0;
    return { enc, list, bookCount, running: list.filter(x => x.status !== 'spare').length };
  }

  function renderTray(hud) {
    const t = trayModel();
    const c = combat();
    const e = currentEntry();
    const sig = JSON.stringify([t, c.on, c.round, c.turn, e?.name, !!window.MapView, !!window.Workshop, !!window.Desk]);
    if (sig === ui.hudSig) return;
    ui.hudSig = sig;
    hud.className = 'tbl-hud dm';
    const hidden = t.list.filter(x => x.status === 'hidden' && x.tokenId);
    const title = t.enc ? `${t.enc.num != null ? esc(t.enc.num) + ' · ' : ''}${esc(t.enc.name)}` : 'Creatures on this map';
    const note = t.enc ? `Book has ${t.bookCount}, you're running ${t.running}` : t.list.length ? 'No book fight loaded. Load one from the desk.' : 'No creatures here yet. Load a book setup from the desk or add one.';
    const chip = x => `<button class="tbl-cre st-${x.status.replace(' ', '-')}" data-cre="${esc(x.tokenId || '')}" ${x.status === 'hidden' && x.tokenId ? `title="Reveal ${esc(x.name)} to the players"` : 'tabindex="-1" aria-disabled="true"'}>
        <span class="tbl-cm">${esc(initials(x.name))}</span><span>${esc(x.name)} <span class="tbl-st">· ${x.status}</span></span></button>`;
    hud.innerHTML = `<div class="tbl-hud-l"><h2 class="tbl-head">${c.on ? 'Combat on' : 'Exploring'}</h2><p class="tbl-sub">${c.on ? 'Players see the turn order and their hand.' : 'Players see the map and their sheet.'}</p></div>
      <div class="tbl-tray">
        <div class="tbl-trayhead"><h3>${title}</h3><span class="tbl-grow"></span>
          <button class="tbl-btn" data-act="reveal" ${hidden.length && window.MapView ? '' : 'disabled'}>${ic('eye')}<span>Reveal all</span></button>
          <button class="tbl-btn" data-act="reset" ${(window.Desk && typeof Desk.resetSetup === 'function') || (t.enc && window.MapView && typeof MapView.placeSetup === 'function') ? '' : 'disabled'} title="Put this fight's creatures back where the book places them, hidden">${ic('reset')}<span>Reset to book setup</span></button>
          <button class="tbl-btn" data-act="workshop" ${window.Workshop && typeof Workshop.pick === 'function' ? '' : 'disabled'}>${ic('plus')}<span>Add from workshop</span></button>
        </div>
        <div class="tbl-cres">${t.list.map(chip).join('')}<span class="tbl-sub tbl-trnote">${note}</span></div>
      </div>
      <div class="tbl-hud-r">${c.on ? `<h3>Round ${esc(c.round || 1)}</h3><p class="tbl-sub">${esc(e ? e.name : '')}'s turn</p>` : '<h3>Book setup</h3><p class="tbl-sub">Hidden creatures have a dashed ring. Click one to reveal it.</p>'}</div>`;
  }

  // "Open bag": the character's inventory, coins and things to use (js/items.js)
  function bagBtn(ch) {
    if (!window.Items || typeof Items.openBag !== 'function') return '';
    let sum = '';
    try { sum = typeof Items.bagSummary === 'function' ? Items.bagSummary(ch) : ''; } catch {}
    return `<button type="button" class="tbl-bag" data-act="bag" data-char="${esc(ch.id)}" aria-label="Open ${esc(ch.name)}'s bag${sum ? ': ' + esc(sum) : ''}"${sum ? ` title="${esc(sum)}"` : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7V6a4 4 0 0 1 8 0v1M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><span>Bag</span>${sum ? `<small>${esc(sum)}</small>` : ''}</button>`;
  }
  function onHudClick(e) {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tab) { ui.handFor = b.dataset.tab; ui.hudSig = ''; renderHUD(); return; }
    const act = b.dataset.act;
    const MV = window.MapView;
    if (act === 'who') openPicker(true);
    else if (act === 'bag') { if (window.Items && typeof Items.openBag === 'function') Items.openBag(b.dataset.char); }
    else if (b.dataset.cre && MV && typeof MV.reveal === 'function' && b.classList.contains('st-hidden')) MV.reveal([b.dataset.cre]);
    else if (act === 'reveal' && MV && typeof MV.reveal === 'function') MV.reveal(trayModel().list.filter(x => x.status === 'hidden' && x.tokenId).map(x => x.tokenId));
    else if (act === 'reset') resetSetup();
    else if (act === 'workshop' && window.Workshop && typeof Workshop.pick === 'function') {
      // Workshop.pick calls back with { monsterId, count, monster }
      Workshop.pick(p => {
        if (!p || !MV) return;
        const mon = p.monster || (window.Workshop.get && Workshop.get(p.monsterId)) || { id: p.monsterId, name: p.monsterId };
        const n = Math.max(1, Math.min(20, +p.count || 1));
        const spec = { name: mon.name || 'Creature', img: mon.img || null, color: mon.color || '', size: mon.size, monsterId: p.monsterId || mon.id, type: 'enemy', hidden: true };
        let ids = [];
        if (typeof MV.addTokens === 'function') ids = MV.addTokens(spec, n) || [];
        else if (typeof MV.addToken === 'function') for (let i = 0; i < n; i++) { const id = MV.addToken(spec); if (id) ids.push(id); }
        // A fight is loaded: put them in the tracker too, so they show in this tray and can be revealed
        const D = window.Desk;
        if (ids.length && D && typeof D.addMonster === 'function' && (S().get('dm') || {}).tracker) {
          const toks = typeof MV.tokens === 'function' ? MV.tokens() : [];
          ids.forEach(id => { const t = toks.find(x => x.id === id); D.addMonster(spec.monsterId, { tokenId: id, name: t ? t.name : undefined, hidden: true }); });
        }
      });
    }
  }

  function resetSetup() {
    const D = window.Desk, MV = window.MapView;
    if (D && typeof D.resetSetup === 'function') return D.resetSetup();
    const t = trayModel();
    if (!t.enc || !MV || typeof MV.placeSetup !== 'function') return;
    if (!confirm('Put this fight back to the book setup? Damage and positions reset.')) return;
    // The old tokens go only when the DM clicks the new spot (Esc changes nothing)
    MV.placeSetup(asList(t.enc.creatures), { hidden: true, encounterId: t.enc.id, replace: t.list.map(x => x.tokenId).filter(Boolean) });
  }

  function onHudSubmit(e) {
    e.preventDefault();
    const form = e.target.closest('form'); if (!form) return;
    $$('input[data-init]', form).forEach(i => {
      const n = parseInt(i.value, 10);
      if (!isNaN(n)) S().set('initRolls/' + i.dataset.init, n);
    });
  }

  // ---------- "Who's at this laptop?" ----------
  function maybePick() {
    if (isDM() || !launched || ui.pickerOpen || ui.pickerDismissed) return;
    if (!chars().length || myIds().length) return;
    openPicker(false);
  }

  function openPicker(byHand) {
    if (isDM() || !ensure()) return;
    ui.pickerOpen = true;
    ui.pick = myIds().slice();
    const me = String(st().currentUser?.name || '').trim().toLowerCase();
    const mine = chars().filter(c => me && String(c.player || '').trim().toLowerCase() === me);
    if (!ui.pick.length && mine.length === 1) ui.pick = [mine[0].id];
    drawPicker(byHand);
    const first = $('#tbl-picker [data-pick]', root); if (first) first.focus();
  }

  function drawPicker(cancellable) {
    const el = $('#tbl-picker', root);
    const me = String(st().currentUser?.name || '').trim().toLowerCase();
    const isMineC = c => me && String(c.player || '').trim().toLowerCase() === me;
    const mine = chars().filter(isMineC), others = chars().filter(c => !isMineC(c));
    const full = ui.pick.length >= 2;
    const btn = c => {
      const on = ui.pick.includes(c.id);
      return `<button class="tbl-pickc ${on ? 'on' : ''}" data-pick="${c.id}" aria-pressed="${on}" ${!on && full ? 'disabled' : ''} style="--c:${colorOf(c.id)}">
        <span class="tbl-m">${c.portrait ? `<img src="${esc(c.portrait)}" alt="">` : `<span>${esc(initials(c.name))}</span>`}</span>
        <span class="tbl-pickt"><b>${esc(c.name)}</b><small>${esc([className(c), c.level ? 'level ' + c.level : '', c.player ? 'played by ' + c.player : ''].filter(Boolean).join(' · '))}</small></span></button>`;
    };
    el.hidden = false;
    el.innerHTML = `<div class="tbl-dialog" role="dialog" aria-modal="true" aria-labelledby="tbl-pick-h">
      <h2 id="tbl-pick-h">Who's at this laptop?</h2>
      <p class="tbl-sub">Pick your character. If two of you share this laptop, pick both.</p>
      ${mine.length ? `<h3>Yours</h3><div class="tbl-picklist">${mine.map(btn).join('')}</div>` : ''}
      ${others.length ? `<h3>${mine.length ? 'Everyone else' : 'Characters in this campaign'}</h3><div class="tbl-picklist">${others.map(btn).join('')}</div>` : ''}
      <p class="tbl-sub tbl-pickhint">${full ? 'Two characters is the most for one laptop.' : '&nbsp;'}</p>
      <div class="tbl-pickacts">${cancellable || myIds().length ? '<button class="tbl-btn" data-pickact="cancel">Cancel</button>' : '<button class="tbl-btn" data-pickact="cancel">Later</button>'}
        <button class="tbl-btn primary" data-pickact="ok" ${ui.pick.length ? '' : 'disabled'}>Confirm${ui.pick.length ? ': ' + esc(ui.pick.map(id => charById(id)?.name).join(' & ')) : ''}</button></div>
    </div>`;
  }

  function closePicker() {
    const el = $('#tbl-picker', root); if (el) { el.hidden = true; el.innerHTML = ''; }
    ui.pickerOpen = false;
    const b = $('#tbl-btns [data-act="who"]', root); if (b) b.focus();
  }

  function onPickerClick(e) {
    if (e.target.id === 'tbl-picker') return; // clicks on the scrim do nothing; choose or press Escape
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.pick) {
      const id = b.dataset.pick;
      ui.pick = ui.pick.includes(id) ? ui.pick.filter(x => x !== id) : ui.pick.concat(id).slice(0, 2);
      drawPicker(true);
      const again = $(`#tbl-picker [data-pick="${id}"]`, root); if (again) again.focus();
    } else if (b.dataset.pickact === 'ok' && ui.pick.length) {
      const ids = ui.pick.slice();
      closePicker();
      ui.pickerDismissed = true;
      S().setMyChars(ids);
    } else if (b.dataset.pickact === 'cancel') {
      ui.pickerDismissed = true;
      closePicker();
    }
  }

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && ui.pickerOpen) { ui.pickerDismissed = true; closePicker(); }
  });

  // ---------- map mount ----------
  const panelShown = () => !!document.getElementById('panel-table')?.classList.contains('active');
  let mountTimer = null;
  function mountMap() {
    clearTimeout(mountTimer);
    mountTimer = setTimeout(() => {
      const el = root && $('#tbl-map', root);
      if (el && panelShown() && window.MapView && typeof MapView.mount === 'function') tryv(() => MapView.mount(el));
    }, 60);
  }
  function watchMapSize() {
    const el = $('#tbl-map', root);
    if (window.ResizeObserver && el) {
      let last = '';
      new ResizeObserver(() => { const k = el.clientWidth + 'x' + el.clientHeight; if (k !== last && el.clientWidth) { last = k; mountMap(); } }).observe(el);
    }
  }
  window.addEventListener('resize', () => { if (panelShown()) mountMap(); });

  // ---------- rendering ----------
  function renderAll() {
    if (!ensure()) return;
    renderTop(); renderDeal(); renderSeats(); renderHUD();
    maybePick();
  }
  const run = (...fns) => () => { if (!ensure()) return; fns.forEach(f => tryv(() => f())); };

  function hook() {
    if (!window.Session) return;
    const s = window.Session;
    s.on('launch', () => { launched = true; ui.pickerDismissed = false; renderAll(); });
    s.on('combat', run(renderTop, renderDeal, renderSeats, renderHUD));
    s.on('used', run(renderHUD));
    s.on('initRolls', run(renderHUD));
    s.on('presence', () => { tryv(notePresence); run(renderSeats)(); });
    s.on('live', run(renderTop));
    s.on('chars', run(renderTop, renderDeal, renderSeats, renderHUD, maybePick));
    s.on('world', run(renderTop, renderHUD));
    s.on('me', run(renderTop, renderSeats, renderHUD));
    s.on('dm', run(renderDeal, renderHUD));
    s.on('buttons', run(renderTop));
    s.on('book', () => { if (isDM()) run(renderHUD)(); });   // ENCOUNTERS/MONSTERS filled in place from dm/book (DM only)
    s.on('panel', id => { if (id === 'table') { renderAll(); mountMap(); } });
    // presence entries age out without an event: refresh the seats now and then
    setInterval(() => { if (built && panelShown()) tryv(renderSeats); }, 30000);
  }
  if (window.Session) hook(); else document.addEventListener('DOMContentLoaded', hook);

  window.Table = {
    render: renderAll,
    openPicker: () => openPicker(true),
    mountMap,
    root: () => root,
  };
})();
