// ============================================================
// WORKSHOP: the DM's monster library (panel-workshop, nav tab "Monsters").
// See docs/rework/CONTRACT.md.
//   Workshop.render()        draw #workshop-root
//   Workshop.allMonsters()   built-in MONSTERS + custom dm/monsters (custom wins), keyed by id
//   Workshop.get(id)         one monster from that merge
//   Workshop.pick(cb)        dialog: choose a monster and a count -> cb({monsterId, count, monster})
// Custom monsters live in campaigns/<id>/dm/monsters/<id> (Session.setDM).
// A copy of a book monster keeps the book id, so it replaces the book one
// everywhere (encounters included) until the copy is deleted.
// ============================================================
(function () {
  const SIZES = ['Tiny', 'Small', 'Medium', 'Large', 'Huge', 'Gargantuan'];
  const STATS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mod = n => { const m = Math.floor(((+n || 10) - 10) / 2); return (m >= 0 ? '+' : '') + m; };
  const builtIn = () => window.MONSTERS || {};
  const customRaw = () => (window.Session && Session.get('dm') && Session.get('dm').monsters) || {};

  // Firebase drops empty arrays and may hand arrays back as objects: normalise
  const list = v => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : []).filter(Boolean);
  function normalize(m, id) {
    m = Object.assign({}, m || {});
    m.id = m.id || id;
    m.stats = Object.assign({ str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, m.stats || {});
    m.traits = list(m.traits); m.actions = list(m.actions); m.reactions = list(m.reactions);
    return m;
  }
  function custom() { const out = {}; Object.entries(customRaw()).forEach(([id, m]) => { if (m) out[id] = normalize(m, id); }); return out; }
  function allMonsters() { return Object.assign({}, builtIn(), custom()); }
  const foeColor = () => (getComputedStyle(document.documentElement).getPropertyValue('--c-foe') || '').trim() || '#C24A3E';
  const initials = n => String(n || '?').replace(/\(.*?\)/g, '').trim().split(/\s+/).filter(w => !/^(of|the|a|an)$/i.test(w)).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || '?';
  const sortByName = arr => arr.sort((a, b) => String(a.name).localeCompare(String(b.name)));

  function medallion(m, cls) {
    const c = esc(m.color || foeColor());
    return m.img
      ? `<span class="wk-med ${cls || ''}" style="--wk-c:${c}"><img src="${esc(m.img)}" alt=""></span>`
      : `<span class="wk-med ${cls || ''}" style="--wk-c:${c}">${esc(initials(m.name))}</span>`;
  }
  const subline = m => [m.size, m.type].filter(Boolean).join(' ') + (m.cr !== undefined && m.cr !== '' ? ' · CR ' + m.cr : '');

  // ---------- state ----------
  const S = { sel: null, mode: 'view', draft: null, isNew: false, q: '', confirmDel: false, msg: '' };

  // ---------- CSS ----------
  function injectCSS() {
    if (document.getElementById('workshop-css')) return;
    const st = document.createElement('style');
    st.id = 'workshop-css';
    st.textContent = `
#workshop-root{font-family:var(--f-body);font-size:var(--fs-md);color:var(--c-text);display:grid;grid-template-columns:minmax(250px,320px) minmax(0,1fr);gap:34px;height:var(--wk-h,calc(100vh - 140px));min-height:320px}
#workshop-root *{box-sizing:border-box}
#workshop-root button,.wk-dlg button{font-family:var(--f-body)}
.wk-col{min-height:0;overflow:auto;scrollbar-width:thin;scrollbar-color:var(--c-bronze-lo) transparent}
.wk-side{display:flex;flex-direction:column;gap:12px;padding-right:6px;overflow:hidden}
.wk-side .wk-scroll{flex:1;min-height:0;overflow:auto;scrollbar-width:thin;scrollbar-color:var(--c-bronze-lo) transparent;padding-right:4px}
.wk-title{font-size:var(--fs-xl);font-weight:600;letter-spacing:.02em;margin:0}
.wk-hint{color:var(--c-muted);font-size:var(--fs-sm);line-height:1.35;margin:0}
.wk-search,.wk-in,.wk-ta,.wk-sel{width:100%;font-family:var(--f-body);font-size:var(--fs-md);color:var(--c-text);background:var(--c-surface-3);border:1px solid var(--c-line);border-radius:var(--r-sm);padding:6px 10px;outline:none}
.wk-search{border-radius:var(--r-pill);padding:7px 16px}
.wk-in:focus,.wk-ta:focus,.wk-sel:focus,.wk-search:focus{border-color:var(--c-bronze-hi)}
.wk-ta{resize:vertical;min-height:58px;line-height:1.35}
.wk-sel{appearance:auto}
#workshop-root :focus-visible,.wk-dlg :focus-visible{outline:2px solid var(--c-bronze-hi);outline-offset:2px}
.wk-btn{height:34px;padding:0 16px;border-radius:var(--r-pill);border:1px solid var(--c-line-2);background:rgba(255,240,210,.04);color:var(--c-text);font-size:var(--fs-md);cursor:pointer;display:inline-flex;align-items:center;gap:7px;white-space:nowrap}
.wk-btn:hover{background:rgba(255,240,210,.1)}
.wk-btn.pri{background:var(--c-fire);color:var(--c-fire-ink);border-color:transparent;font-weight:600;box-shadow:0 0 14px var(--c-fire-glow)}
.wk-btn.pri:hover{filter:brightness(1.08)}
.wk-btn.ghost{border-color:transparent;background:none;color:var(--c-muted)}
.wk-btn.ghost:hover{color:var(--c-text);background:rgba(255,240,210,.06)}
.wk-btn.bad{color:var(--c-bad);border-color:rgba(224,100,90,.45)}
.wk-btn.bad.sure{background:var(--c-hp);color:var(--c-text);border-color:transparent}
.wk-btn.sm{height:28px;padding:0 12px;font-size:var(--fs-sm)}
.wk-group{font-variant:small-caps;letter-spacing:.08em;color:var(--c-bronze-hi);font-size:var(--fs-sm);margin:14px 0 2px;padding-bottom:4px;border-bottom:1px solid var(--c-line)}
.wk-group:first-child{margin-top:2px}
.wk-row{display:flex;align-items:center;gap:11px;width:100%;padding:7px 10px;border:0;border-radius:var(--r-md);background:none;color:var(--c-text);text-align:left;cursor:pointer}
.wk-row:hover{background:var(--c-surface-2)}
.wk-row.on{background:var(--c-surface-2);box-shadow:inset 3px 0 0 var(--c-bronze-hi)}
.wk-row b{display:block;font-weight:600;font-size:var(--fs-md);line-height:1.15}
.wk-row small{display:block;color:var(--c-muted);font-size:var(--fs-xs);line-height:1.2}
.wk-row .wk-tag{margin-left:auto;font-size:var(--fs-xs);color:var(--c-faint);font-style:italic;white-space:nowrap}
.wk-med{flex:none;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;overflow:hidden;font-size:var(--fs-xs);font-weight:700;color:var(--c-text);background:radial-gradient(90% 90% at 50% 30%,var(--c-surface-3),var(--c-inset));box-shadow:0 0 0 2px var(--wk-c),0 0 0 4px var(--c-inset),0 0 0 5px var(--c-bronze-lo)}
.wk-med img{width:100%;height:100%;object-fit:cover}
.wk-med.big{width:76px;height:76px;font-size:var(--fs-xl)}
.wk-empty{color:var(--c-faint);font-style:italic;font-size:var(--fs-sm);padding:6px 10px}
/* detail */
.wk-main{padding:2px 14px 30px 2px}
.wk-head{display:flex;align-items:center;gap:18px;margin-bottom:6px}
.wk-head h2{font-size:28px;font-weight:600;margin:0;line-height:1.05}
.wk-head .wk-sub{color:var(--c-muted);font-style:italic}
.wk-head .wk-acts{margin-left:auto;display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}
.wk-rule{height:1px;border:0;margin:14px 0;background:linear-gradient(90deg,var(--c-bronze-lo),var(--c-line) 60%,transparent)}
.wk-core{display:flex;gap:28px;flex-wrap:wrap}
.wk-core div{line-height:1.2}.wk-core b{font-variant:small-caps;letter-spacing:.06em;color:var(--c-bronze-hi);font-weight:600;margin-right:6px}
.wk-abil{display:grid;grid-template-columns:repeat(6,minmax(54px,74px));gap:6px 14px;margin:12px 0 4px}
.wk-abil div{text-align:center;line-height:1.15}
.wk-abil small{display:block;font-variant:small-caps;letter-spacing:.08em;color:var(--c-bronze-hi);font-size:var(--fs-xs)}
.wk-abil span{color:var(--c-muted);font-size:var(--fs-sm)}
.wk-lines p{margin:3px 0;line-height:1.35}
.wk-lines b{font-weight:600}
.wk-sec{font-variant:small-caps;letter-spacing:.08em;color:var(--c-bronze-hi);font-size:var(--fs-lg);margin:18px 0 6px;font-weight:600}
.wk-entry{margin:0 0 8px;line-height:1.4}
.wk-entry > b{font-weight:600;font-style:italic;margin-right:4px}
.wk-chip{display:inline-flex;align-items:center;height:24px;padding:0 10px;margin:0 3px;border-radius:var(--r-pill);border:1px solid var(--c-line-2);background:rgba(255,240,210,.05);color:var(--c-text);font-size:var(--fs-sm);font-weight:600;cursor:pointer;vertical-align:1px}
.wk-chip:hover{border-color:var(--c-bronze-hi);background:rgba(255,240,210,.12)}
.wk-notes{color:var(--c-text);line-height:1.4;margin:0 0 8px;white-space:pre-wrap}
.wk-notes-l{font-variant:small-caps;letter-spacing:.06em;color:var(--c-muted);margin-right:6px}
.wk-msg{color:var(--c-muted);font-style:italic;margin:6px 0 0}
.wk-rolled{min-height:1.4em;margin:0 0 6px;color:var(--c-muted)}.wk-rolled b{color:var(--c-text);font-size:var(--fs-lg)}.wk-rolled span{color:var(--c-faint);font-size:var(--fs-sm);margin-left:4px}
/* form */
.wk-form{display:flex;flex-direction:column;gap:4px;max-width:980px}
.wk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px 16px}
.wk-grid.w2{grid-template-columns:repeat(auto-fill,minmax(260px,1fr))}
.wk-f{display:flex;flex-direction:column;gap:3px;min-width:0}
.wk-f > span{font-variant:small-caps;letter-spacing:.06em;color:var(--c-muted);font-size:var(--fs-sm)}
.wk-stats{display:grid;grid-template-columns:repeat(6,minmax(60px,90px));gap:10px}
.wk-stats .wk-in{text-align:center}
.wk-item{display:grid;grid-template-columns:minmax(140px,1.1fr) 80px 120px minmax(200px,3fr) auto;gap:8px;align-items:start;padding:8px 0;border-bottom:1px solid var(--c-line)}
.wk-item.trait{grid-template-columns:minmax(140px,1fr) minmax(220px,3fr) auto}
.wk-item .wk-ta{min-height:36px}
.wk-tok{display:flex;align-items:center;gap:18px;flex-wrap:wrap}
.wk-tok input[type=color]{width:44px;height:34px;padding:0;border:1px solid var(--c-line-2);border-radius:var(--r-sm);background:none;cursor:pointer}
.wk-savebar{position:sticky;bottom:0;display:flex;gap:10px;align-items:center;padding:14px 0 4px;margin-top:14px;background:linear-gradient(180deg,transparent,var(--c-ground) 40%)}
.wk-err{color:var(--c-bad);font-style:italic}
/* picker dialog */
.wk-back{position:fixed;inset:0;z-index:9000;background:rgba(8,6,5,.72);display:grid;place-items:center}
.wk-dlg{font-family:var(--f-body);font-size:var(--fs-md);color:var(--c-text);width:min(560px,calc(100vw - 40px));max-height:min(720px,calc(100vh - 60px));display:flex;flex-direction:column;gap:12px;padding:22px 24px 18px;border-radius:var(--r-lg);background:radial-gradient(120% 80% at 50% 0,var(--c-surface-2),var(--c-surface) 70%);box-shadow:inset 0 0 0 1px var(--c-line-2),var(--shadow-1),0 0 60px rgba(0,0,0,.6)}
.wk-dlg h3{margin:0;font-size:var(--fs-xl);font-weight:600}
.wk-dlg .wk-list{flex:1;min-height:120px;overflow:auto;scrollbar-width:thin;scrollbar-color:var(--c-bronze-lo) transparent;margin:0 -6px;padding:0 6px}
.wk-dlg .wk-foot{display:flex;align-items:center;gap:10px;padding-top:10px;border-top:1px solid var(--c-line)}
.wk-count{display:flex;align-items:center;gap:6px}
.wk-count .wk-in{width:56px;text-align:center}
.wk-count .wk-btn{width:34px;padding:0;justify-content:center}
`;
    document.head.appendChild(st);
  }

  // ---------- sizing: the panel fits the window and scrolls inside ----------
  function fit() {
    const root = document.getElementById('workshop-root');
    if (!root || !root.offsetParent) return;
    const top = root.getBoundingClientRect().top;
    const pad = parseFloat(getComputedStyle(root.closest('.main-content') || document.body).paddingBottom) || 0;
    root.style.setProperty('--wk-h', Math.max(320, Math.floor(window.innerHeight - top - pad - 4)) + 'px');
  }

  // ---------- list ----------
  function listHTML() {
    const q = S.q.trim().toLowerCase();
    const hit = m => !q || (m.name + ' ' + m.type + ' ' + m.cr).toLowerCase().includes(q);
    const cus = custom(), bi = builtIn();
    const mine = sortByName(Object.values(cus).filter(hit));
    const book = sortByName(Object.values(bi).filter(hit));
    const row = (m, src) => {
      const tag = src === 'custom' && bi[m.id] ? 'replaces book' : src === 'book' && cus[m.id] ? 'you have a copy' : '';
      const on = S.sel && S.sel.id === m.id && S.sel.src === src;
      return `<button class="wk-row${on ? ' on' : ''}" data-sel="${esc(m.id)}" data-src="${src}">${medallion(m)}<span><b>${esc(m.name)}</b><small>${esc(subline(m))}</small></span>${tag ? `<span class="wk-tag">${tag}</span>` : ''}</button>`;
    };
    return `<div class="wk-group">Your monsters</div>${mine.length ? mine.map(m => row(m, 'custom')).join('') : `<div class="wk-empty">${q ? 'None match.' : 'None yet. Make one, or copy one from the book.'}</div>`}
      <div class="wk-group">From the book</div>${book.length ? book.map(m => row(m, 'book')).join('') : '<div class="wk-empty">None match.</div>'}`;
  }

  // ---------- read-only stat block ----------
  function rollChips(a) {
    let h = '';
    if (a.toHit) h += `<button class="wk-chip" data-roll="1d20${esc(String(a.toHit).replace(/\s/g, ''))}" data-label="${esc(a.name)} to hit" title="Roll to hit">${esc(a.toHit)}</button>`;
    if (a.damage) h += `<button class="wk-chip" data-roll="${esc(a.damage)}" data-label="${esc(a.name)} damage" title="Roll damage">${esc(a.damage)}</button>`;
    return h;
  }
  function entries(arr, chips) {
    return arr.map(a => `<p class="wk-entry"><b>${esc(a.name)}.</b>${chips ? rollChips(a) : ''} ${esc(a.text)}</p>`).join('');
  }
  function viewHTML(m, src) {
    const line = (k, v) => v ? `<p><b>${k}</b> ${esc(v)}</p>` : '';
    const isBook = src === 'book';
    const hasCopy = isBook && custom()[m.id];
    const acts = isBook
      ? `<button class="wk-btn pri" data-act="copy">${hasCopy ? 'Edit your copy' : 'Copy to edit'}</button>`
      : `<button class="wk-btn pri" data-act="edit">Edit</button><button class="wk-btn" data-act="dup">Duplicate</button>
         <button class="wk-btn bad${S.confirmDel ? ' sure' : ''}" data-act="del">${S.confirmDel ? 'Delete for good?' : 'Delete'}</button>`;
    return `<div class="wk-head">${medallion(m, 'big')}<div><h2>${esc(m.name)}</h2>
        <div class="wk-sub">${esc([m.size, m.type].filter(Boolean).join(' '))}${m.alignment ? ', ' + esc(m.alignment) : ''}${isBook ? ' · from the book' : ''}</div></div>
        <div class="wk-acts">${acts}</div></div>
      ${S.msg ? `<p class="wk-msg">${esc(S.msg)}</p>` : ''}
      <hr class="wk-rule">
      <div class="wk-core"><div><b>Armor Class</b>${esc(m.ac)}${m.acNote ? ' (' + esc(m.acNote) + ')' : ''}</div>
        <div><b>Hit Points</b>${esc(m.hp)}${m.hpFormula ? ' (' + esc(m.hpFormula) + ')' : ''}</div>
        <div><b>Speed</b>${esc(m.speed)}</div></div>
      <div class="wk-abil">${STATS.map(k => `<div><small>${k}</small>${esc(m.stats[k])} <span>(${mod(m.stats[k])})</span></div>`).join('')}</div>
      <hr class="wk-rule">
      <div class="wk-lines">${line('Saving Throws', m.saves)}${line('Skills', m.skills)}${line('Resistances', m.resistances)}${line('Immunities', m.immunities)}${line('Senses', m.senses)}${line('Languages', m.languages)}
        <p><b>Challenge</b> ${esc(m.cr)}${m.xp ? ' (' + esc(Number(m.xp).toLocaleString()) + ' XP)' : ''}</p></div>
      ${m.traits.length ? '<div class="wk-sec">Traits</div>' + entries(m.traits, false) : ''}
      ${m.actions.length ? '<div class="wk-sec">Actions</div><p class="wk-rolled" id="wk-rolled" aria-live="polite"></p>' + entries(m.actions, true) : ''}
      ${m.reactions.length ? '<div class="wk-sec">Reactions</div>' + entries(m.reactions, true) : ''}
      ${m.tactics || m.partyNotes ? `<div class="wk-sec">Your notes</div>
        ${m.tactics ? `<p class="wk-notes"><span class="wk-notes-l">Tactics</span>${esc(m.tactics)}</p>` : ''}
        ${m.partyNotes ? `<p class="wk-notes"><span class="wk-notes-l">This party</span>${esc(m.partyNotes)}</p>` : ''}` : ''}
      ${isBook ? `<p class="wk-hint" style="margin-top:18px">Book monsters can't be changed here. "Copy to edit" makes your own version with the same name; it replaces this one in the encounters until you delete it.</p>` : ''}`;
  }

  // ---------- edit form ----------
  const fld = (label, key, val, opts) => {
    opts = opts || {};
    const v = esc(val == null ? '' : val);
    const input = opts.area
      ? `<textarea class="wk-ta" data-k="${key}" rows="${opts.rows || 2}">${v}</textarea>`
      : `<input class="wk-in" data-k="${key}" value="${v}"${opts.num ? ' type="number"' : ''}${opts.ph ? ` placeholder="${esc(opts.ph)}"` : ''}${opts.req ? ' required' : ''}>`;
    return `<label class="wk-f${opts.cls ? ' ' + opts.cls : ''}"><span>${label}</span>${input}</label>`;
  };
  function itemsHTML(kind, arr) {
    const withRoll = kind !== 'traits';
    return arr.map((a, i) => withRoll
      ? `<div class="wk-item" data-list="${kind}" data-i="${i}">
          <input class="wk-in" data-ik="name" value="${esc(a.name)}" placeholder="Name" aria-label="Name">
          <input class="wk-in" data-ik="toHit" value="${esc(a.toHit)}" placeholder="+4" aria-label="To hit">
          <input class="wk-in" data-ik="damage" value="${esc(a.damage)}" placeholder="2d6+2" aria-label="Damage dice">
          <textarea class="wk-ta" data-ik="text" rows="2" placeholder="What it does" aria-label="Description">${esc(a.text)}</textarea>
          <button class="wk-btn ghost sm" data-rm="${kind}" data-i="${i}" title="Remove">Remove</button></div>`
      : `<div class="wk-item trait" data-list="${kind}" data-i="${i}">
          <input class="wk-in" data-ik="name" value="${esc(a.name)}" placeholder="Name" aria-label="Name">
          <textarea class="wk-ta" data-ik="text" rows="2" placeholder="What it does" aria-label="Description">${esc(a.text)}</textarea>
          <button class="wk-btn ghost sm" data-rm="${kind}" data-i="${i}" title="Remove">Remove</button></div>`).join('');
  }
  function formHTML(d) {
    const replacing = builtIn()[d.id];
    return `<div class="wk-head">${medallion(d, 'big')}<div><h2>${esc(d.name || 'New monster')}</h2>
        <div class="wk-sub">${S.isNew ? (replacing ? 'Your copy of a book monster: it replaces the book one in the encounters' : 'A new monster') : 'Editing your monster'}</div></div></div>
      <hr class="wk-rule">
      <form class="wk-form" id="wk-form" novalidate>
        <div class="wk-grid w2">${fld('Name', 'name', d.name, { req: true, ph: 'e.g. Vampire spawn' })}${fld('Type', 'type', d.type, { ph: 'undead' })}</div>
        <div class="wk-grid">
          <label class="wk-f"><span>Size</span><select class="wk-sel" data-k="size">${SIZES.map(s => `<option${s === d.size ? ' selected' : ''}>${s}</option>`).join('')}</select></label>
          ${fld('Alignment', 'alignment', d.alignment)}${fld('Armor Class', 'ac', d.ac, { num: true })}${fld('AC note', 'acNote', d.acNote, { ph: 'natural armor' })}
          ${fld('Hit points', 'hp', d.hp, { num: true })}${fld('HP dice', 'hpFormula', d.hpFormula, { ph: '5d8' })}${fld('Speed', 'speed', d.speed, { ph: '30 ft' })}
          ${fld('Challenge', 'cr', d.cr, { ph: '1/2' })}${fld('XP', 'xp', d.xp, { num: true })}
        </div>
        <div class="wk-sec">Abilities</div>
        <div class="wk-stats">${STATS.map(k => `<label class="wk-f"><span>${k}</span><input class="wk-in" type="number" data-stat="${k}" value="${esc(d.stats[k])}"></label>`).join('')}</div>
        <div class="wk-sec">Defences and senses</div>
        <div class="wk-grid w2">${fld('Saving throws', 'saves', d.saves, { ph: 'Dex +5, Wis +3' })}${fld('Skills', 'skills', d.skills, { ph: 'Stealth +5' })}
          ${fld('Resistances', 'resistances', d.resistances)}${fld('Immunities', 'immunities', d.immunities, { ph: 'Poison. Conditions: poisoned' })}
          ${fld('Senses', 'senses', d.senses, { ph: 'Darkvision 60 ft, passive Perception 10' })}${fld('Languages', 'languages', d.languages)}</div>
        <div class="wk-sec">Traits</div>${itemsHTML('traits', d.traits)}
        <div><button type="button" class="wk-btn sm" data-addrow="traits">Add trait</button></div>
        <div class="wk-sec">Actions</div>
        <p class="wk-hint">To hit like <i>+4</i> and damage like <i>2d6+2</i> become clickable rolls on the desk.</p>
        ${itemsHTML('actions', d.actions)}
        <div><button type="button" class="wk-btn sm" data-addrow="actions">Add action</button></div>
        <div class="wk-sec">Reactions</div>${itemsHTML('reactions', d.reactions)}
        <div><button type="button" class="wk-btn sm" data-addrow="reactions">Add reaction</button></div>
        <div class="wk-sec">Your notes</div>
        <div class="wk-grid w2">${fld('Tactics', 'tactics', d.tactics, { area: true, rows: 3 })}${fld('This party', 'partyNotes', d.partyNotes, { area: true, rows: 3 })}</div>
        <div class="wk-sec">Token</div>
        <div class="wk-tok">${medallion(d, 'big')}
          <label class="wk-btn" tabindex="0" id="wk-upload-l">Upload image<input type="file" accept="image/*" id="wk-upload" hidden></label>
          ${d.img ? '<button type="button" class="wk-btn ghost" data-act="noimg">Remove image</button>' : ''}
          <label class="wk-f" style="flex-direction:row;align-items:center;gap:10px"><span>Ring colour</span><input type="color" data-k="color" value="${esc(d.color || foeColor())}"></label>
        </div>
        <div class="wk-savebar"><button type="submit" class="wk-btn pri">Save</button>
          ${!S.isNew ? '<button type="button" class="wk-btn" data-act="saveas">Save as a new monster</button>' : ''}
          <button type="button" class="wk-btn ghost" data-act="cancel">Cancel</button>
          <span class="wk-err" id="wk-err"></span></div>
      </form>`;
  }
  // Read the form back into the draft
  function collect() {
    const f = document.getElementById('wk-form'); if (!f || !S.draft) return S.draft;
    const d = S.draft;
    f.querySelectorAll('[data-k]').forEach(el => { const k = el.dataset.k; d[k] = el.type === 'number' ? (el.value === '' ? '' : Number(el.value)) : el.value; });
    f.querySelectorAll('[data-stat]').forEach(el => { d.stats[el.dataset.stat] = el.value === '' ? 10 : Number(el.value); });
    ['traits', 'actions', 'reactions'].forEach(kind => {
      d[kind] = [...f.querySelectorAll(`.wk-item[data-list="${kind}"]`)].map(row => {
        const o = {}; row.querySelectorAll('[data-ik]').forEach(el => { o[el.dataset.ik] = el.value.trim(); });
        if (!o.toHit) delete o.toHit; if (!o.damage) delete o.damage;
        return o;
      });
    });
    return d;
  }
  const blank = () => normalize({ name: '', size: 'Medium', type: '', alignment: 'unaligned', ac: 12, acNote: '', hp: 10, hpFormula: '', speed: '30 ft', saves: '', skills: '', senses: '', immunities: '', resistances: '', languages: '', cr: '1', xp: 200, traits: [], actions: [{ name: '', text: '', toHit: '', damage: '' }], reactions: [], tactics: '', partyNotes: '', img: '', color: '' });

  function save(asNew) {
    const d = collect();
    const err = document.getElementById('wk-err');
    if (!d.name || !d.name.trim()) { if (err) err.textContent = 'Give it a name first.'; return; }
    if (!(window.Session && Session.isDM())) { if (err) err.textContent = 'Only the DM can save monsters.'; return; }
    const id = asNew || !d.id ? Session.newId('mon') : d.id;
    d.traits = d.traits.filter(a => a.name || a.text);
    d.actions = d.actions.filter(a => a.name || a.text || a.toHit || a.damage);
    d.reactions = d.reactions.filter(a => a.name || a.text);
    const m = Object.assign({}, d, { id, name: d.name.trim(), ac: Number(d.ac) || 0, hp: Number(d.hp) || 0, xp: Number(d.xp) || 0, cr: String(d.cr == null ? '' : d.cr), updatedAt: Date.now() });
    // Optimistic local copy so the list updates before Firebase echoes it back
    const dm = Session.get('dm');
    if (dm) { dm.monsters = dm.monsters || {}; dm.monsters[id] = JSON.parse(JSON.stringify(m)); }
    Session.setDM('monsters/' + id, m);
    S.sel = { id, src: 'custom' }; S.mode = 'view'; S.draft = null; S.isNew = false; S.confirmDel = false;
    S.msg = 'Saved.';
    render();
  }
  function del(id) {
    const dm = Session.get('dm');
    if (dm && dm.monsters) delete dm.monsters[id];
    Session.setDM('monsters/' + id, null);
    S.sel = builtIn()[id] ? { id, src: 'book' } : null;
    S.mode = 'view'; S.confirmDel = false; S.msg = builtIn()[id] ? 'Your copy is gone; the book version is back.' : '';
    render();
  }

  // ---------- render ----------
  function mainHTML() {
    if (S.mode === 'edit' && S.draft) return formHTML(S.draft);
    const src = S.sel && S.sel.src;
    const m = S.sel && (src === 'custom' ? custom()[S.sel.id] : builtIn()[S.sel.id] && normalize(builtIn()[S.sel.id]));
    return m ? viewHTML(m, src) : `<div class="wk-head"><div><h2>Monsters</h2><div class="wk-sub">Your bestiary for this campaign</div></div></div><hr class="wk-rule">
        <p class="wk-hint">Pick a monster on the left to read its stat block, copy a book monster to change it, or make a new one with its own token. Monsters you make here can be added to the map from the table's book-setup tray (Add from workshop).</p>`;
  }
  // View mode, library changed: redraw the list and the stat block, never the search box (keeps focus and caret)
  function renderLibrary() {
    const main = document.getElementById('wk-main');
    if (!main || !document.getElementById('wk-list')) return render();
    renderList();
    const html = mainHTML();
    if (html !== main._wkHtml) { const st = main.scrollTop; main.innerHTML = html; main._wkHtml = html; main.scrollTop = st; }
  }
  function render() {
    const root = document.getElementById('workshop-root');
    if (!root) return;
    injectCSS();
    if (!(window.Session && Session.isDM())) { root.innerHTML = '<p class="wk-hint">The monster workshop is for the DM.</p>'; return; }
    const keepScroll = root.querySelector('.wk-side .wk-scroll')?.scrollTop || 0;
    const main = mainHTML();
    root.innerHTML = `<aside class="wk-side">
        <h1 class="wk-title">Monster workshop</h1>
        <div style="display:flex;gap:8px"><input class="wk-search" id="wk-q" type="search" placeholder="Search monsters" value="${esc(S.q)}" aria-label="Search monsters">
          <button class="wk-btn pri" data-act="new">New</button></div>
        <div class="wk-scroll" id="wk-list">${listHTML()}</div>
      </aside>
      <section class="wk-col wk-main" id="wk-main">${main}</section>`;
    document.getElementById('wk-main')._wkHtml = main;
    const sc = root.querySelector('.wk-side .wk-scroll');
    sc.scrollTop = keepScroll;
    fit();
    const on = sc.querySelector('.wk-row.on');
    if (on && (on.offsetTop < sc.scrollTop || on.offsetTop + on.offsetHeight > sc.scrollTop + sc.clientHeight)) on.scrollIntoView({ block: 'nearest' });
  }
  function renderList() {
    const el = document.getElementById('wk-list'); if (!el) return render();
    const html = listHTML(); if (html === el._wkHtml && el.innerHTML) return; // unchanged: keep focus on a row
    const st = el.scrollTop; el.innerHTML = html; el._wkHtml = html; el.scrollTop = st;
  }

  // ---------- events (delegated once) ----------
  function onClick(e) {
    const root = document.getElementById('workshop-root');
    if (!root || !root.contains(e.target)) return;
    const t = e.target.closest('button,[data-sel]'); if (!t) return;
    if (t.dataset.roll) {
      // Rolls go to the desk dice roller (its history); show the total here too
      const r = window.Dice && Dice.roll ? Dice.roll(t.dataset.roll, t.dataset.label || '') : null;
      const out = document.getElementById('wk-rolled');
      if (out) out.innerHTML = r ? `${esc(t.dataset.label)}: <b>${esc(r.total)}</b>${r.nat === 20 ? ' (natural 20)' : r.nat === 1 ? ' (natural 1)' : ''} <span>${esc(t.dataset.roll)}</span>` : 'The dice roller is not loaded.';
      return;
    }
    if (t.dataset.sel) {
      if (S.mode === 'edit' && !confirmLeave()) return;
      S.sel = { id: t.dataset.sel, src: t.dataset.src }; S.mode = 'view'; S.draft = null; S.confirmDel = false; S.msg = '';
      return render();
    }
    if (t.dataset.addrow) { collect(); S.draft[t.dataset.addrow].push({ name: '', text: '' }); return rerenderForm(t.dataset.addrow); }
    if (t.dataset.rm) { collect(); S.draft[t.dataset.rm].splice(+t.dataset.i, 1); return rerenderForm(); }
    const act = t.dataset.act; if (!act) return;
    const cur = () => S.sel && (S.sel.src === 'custom' ? custom()[S.sel.id] : normalize(builtIn()[S.sel.id]));
    if (act === 'new') { if (S.mode === 'edit' && !confirmLeave()) return; S.draft = blank(); S.isNew = true; S.mode = 'edit'; S.msg = ''; return render(); }
    if (act === 'copy') {
      const existing = custom()[S.sel.id];
      S.draft = JSON.parse(JSON.stringify(existing || cur())); S.isNew = !existing; S.mode = 'edit'; S.msg = '';
      return render();
    }
    if (act === 'edit') { S.draft = JSON.parse(JSON.stringify(cur())); S.isNew = false; S.mode = 'edit'; S.msg = ''; return render(); }
    if (act === 'dup') { const d = JSON.parse(JSON.stringify(cur())); delete d.id; d.name += ' (copy)'; S.draft = d; S.isNew = true; S.mode = 'edit'; S.msg = ''; return render(); }
    if (act === 'del') { if (!S.confirmDel) { S.confirmDel = true; return render(); } return del(S.sel.id); }
    if (act === 'cancel') { S.mode = 'view'; S.draft = null; S.msg = ''; return render(); }
    if (act === 'saveas') return save(true);
    if (act === 'noimg') { collect(); S.draft.img = ''; return rerenderForm(); }
  }
  function rerenderForm(focusList) {
    const main = document.getElementById('wk-main'); if (!main) return render();
    const st = main.scrollTop; main.innerHTML = formHTML(S.draft); main.scrollTop = st;
    if (focusList) { const rows = main.querySelectorAll(`.wk-item[data-list="${focusList}"]`); const last = rows[rows.length - 1]; last && last.querySelector('input').focus(); }
  }
  function confirmLeave() { return window.confirm('Leave without saving this monster?'); }
  function onSubmit(e) { if (e.target && e.target.id === 'wk-form') { e.preventDefault(); save(false); } }
  function onInput(e) {
    if (e.target.id === 'wk-q') { S.q = e.target.value; renderList(); }
  }
  function onChange(e) {
    if (e.target.id !== 'wk-upload') return;
    const file = e.target.files && e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const done = img => { collect(); S.draft.img = img; rerenderForm(); };
      if (typeof window.compressImage === 'function') window.compressImage(ev.target.result, 256, 0.8, done); else done(ev.target.result);
    };
    reader.readAsDataURL(file);
  }
  function onKey(e) {
    // Keyboard for the upload label
    if ((e.key === 'Enter' || e.key === ' ') && e.target.id === 'wk-upload-l') { e.preventDefault(); document.getElementById('wk-upload').click(); }
  }

  // ---------- picker dialog ----------
  function pick(cb) {
    injectCSS();
    const prev = document.activeElement;
    const back = document.createElement('div');
    back.className = 'wk-back';
    back.innerHTML = `<div class="wk-dlg" role="dialog" aria-modal="true" aria-labelledby="wk-dlg-t">
      <h3 id="wk-dlg-t">Add a monster</h3>
      <input class="wk-search" type="search" placeholder="Search monsters" aria-label="Search monsters">
      <div class="wk-list"></div>
      <div class="wk-foot"><div class="wk-count"><span class="wk-hint">How many</span>
        <button class="wk-btn" data-n="-1" aria-label="One fewer">−</button><input class="wk-in" type="number" min="1" max="20" value="1" aria-label="How many">
        <button class="wk-btn" data-n="1" aria-label="One more">+</button></div>
        <span style="flex:1"></span><button class="wk-btn ghost" data-x>Cancel</button><button class="wk-btn pri" data-ok disabled>Add</button></div></div>`;
    document.body.appendChild(back);
    const q = back.querySelector('.wk-search'), lst = back.querySelector('.wk-list'), num = back.querySelector('.wk-count input'), ok = back.querySelector('[data-ok]');
    let sel = null;
    const draw = () => {
      const all = allMonsters(), cus = custom(), term = q.value.trim().toLowerCase();
      const ms = Object.values(all).filter(m => !term || (m.name + ' ' + m.type).toLowerCase().includes(term));
      const mine = sortByName(ms.filter(m => cus[m.id])), book = sortByName(ms.filter(m => !cus[m.id]));
      const row = m => `<button class="wk-row${sel === m.id ? ' on' : ''}" data-id="${esc(m.id)}">${medallion(m)}<span><b>${esc(m.name)}</b><small>${esc(subline(m))} · AC ${esc(m.ac)} · ${esc(m.hp)} HP</small></span></button>`;
      lst.innerHTML = (mine.length ? '<div class="wk-group">Your monsters</div>' + mine.map(row).join('') : '')
        + (book.length ? '<div class="wk-group">From the book</div>' + book.map(row).join('') : '')
        + (!ms.length ? '<div class="wk-empty">None match.</div>' : '');
      ok.disabled = !sel;
    };
    const close = () => { back.remove(); document.removeEventListener('keydown', key, true); prev && prev.focus && prev.focus(); };
    const finish = () => {
      if (!sel) return;
      const m = allMonsters()[sel], count = Math.max(1, Math.min(20, parseInt(num.value, 10) || 1));
      close();
      try { cb && cb({ monsterId: sel, count, monster: normalize(m, sel) }); } catch (err) { console.error('Workshop.pick callback', err); }
    };
    const key = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === 'Enter' && sel && e.target !== q && !e.target.closest('.wk-row')) { e.preventDefault(); finish(); }
    };
    document.addEventListener('keydown', key, true);
    back.addEventListener('click', e => {
      if (e.target === back || e.target.closest('[data-x]')) return close();
      const r = e.target.closest('[data-id]');
      if (r) { const again = sel === r.dataset.id; sel = r.dataset.id; draw(); lst.querySelector(`[data-id="${CSS.escape(sel)}"]`)?.focus(); if (again) finish(); return; }
      const n = e.target.closest('[data-n]');
      if (n) { num.value = Math.max(1, Math.min(20, (parseInt(num.value, 10) || 1) + Number(n.dataset.n))); return; }
      if (e.target.closest('[data-ok]')) finish();
    });
    back.addEventListener('dblclick', e => { const r = e.target.closest('[data-id]'); if (r) { sel = r.dataset.id; finish(); } });
    q.addEventListener('input', draw);
    draw();
    q.focus();
  }

  // ---------- wiring ----------
  function visible() { const p = document.getElementById('panel-workshop'); return !!(p && p.classList.contains('active')); }
  document.addEventListener('click', onClick);
  document.addEventListener('submit', onSubmit);
  document.addEventListener('input', onInput);
  document.addEventListener('change', onChange);
  document.addEventListener('keydown', onKey);
  window.addEventListener('resize', () => { if (visible()) fit(); });
  function hook() {
    if (!window.Session) return;
    Session.on('panel', id => { if (id === 'workshop') { render(); requestAnimationFrame(fit); } });
    // Library changes (another DM window, or Firebase echo): refresh the list; keep an open form intact
    Session.on('dm', () => { if (!visible()) return; if (S.mode === 'edit') renderList(); else renderLibrary(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook); else hook();

  window.Workshop = {
    render,
    allMonsters,
    get(id) { const m = allMonsters()[id]; return m ? normalize(m, id) : null; },
    isCustom(id) { return !!custom()[id]; },
    pick,
  };
})();
