// ============================================================
// LEVEL-BASED CHOICES: the engine (data in js/choices-data.js)
// Works out which picks a character is owed at a level, filters the
// options by their prerequisites, stores the picks, and draws a
// reusable picker plus the "make your choices" dialog.
//
// Stored on the character:
//   c.choices = { invocations:[ids], pactBoon:'blade', metamagic:[ids], arcanum6:'spell-id',
//                 favoredEnemy:[ids], feats:[ids], featStats:{featId:'con'},
//                 manual:{defId:n} (picks made by hand outside the app), ... }
//   Fighting styles stay in c.fightingStyles, Expertise in c.expertise,
//   and metamagic is mirrored to c.metamagic (the hand reads it).
// Loaded before state.js: globals like state/save are only used inside functions.
// ============================================================
(function () {
  const arr = v => (Array.isArray(v) ? v.filter(x => x !== null && x !== undefined && x !== '') : v && typeof v === 'object' ? Object.values(v).filter(Boolean) : v ? [v] : []);
  const clampL = c => Math.max(1, Math.min(20, +c?.level || 1));
  const h = s => (typeof esc === 'function' ? esc(s) : String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])));
  const DEFS = () => window.CHOICE_DEFS || [];
  const ABBR = { str: 'STR', dex: 'DEX', con: 'CON', int: 'INT', wis: 'WIS', cha: 'CHA' };
  // Some saved characters hold names ("Sorcerer", "Half-Elf") instead of ids: read both
  const idOf = (list, v) => {
    if (!v || typeof list === 'undefined' || !list) return v;
    if (list.some(x => x.id === v)) return v;
    const k = String(v).trim().toLowerCase();
    return (list.find(x => x.name.toLowerCase() === k || x.id === k.replace(/\s+/g, '-')) || {}).id || v;
  };
  function normC(c) {
    if (!c) return c;
    const cls = idOf(typeof CLASSES !== 'undefined' ? CLASSES : null, c.class), race = idOf(typeof RACES !== 'undefined' ? RACES : null, c.race);
    return cls === c.class && race === c.race ? c : Object.assign({}, c, { class: cls, race });
  }

  // ---- Who gets what ----
  // Ability Score Improvement levels (fighters and rogues get extra ones)
  function asiLevelsFor(classId) {
    const base = [4, 8, 12, 16, 19];
    if (classId === 'fighter') base.push(6, 14);
    if (classId === 'rogue') base.push(10);
    return base.sort((a, b) => a - b);
  }
  function choiceDef(id) { return DEFS().find(d => d.id === id) || null; }
  function choiceApplies(c, def) {
    if (!c || !def) return false;
    c = normC(c);
    if (def.classes && !def.classes.includes(c.class)) return false;
    if (def.races && !def.races.includes(c.race)) return false;
    if (def.sub) {
      if (!arr(def.sub).includes(c.subclass)) return false;
      if (clampL(c) < ((typeof SUBCLASS_LEVEL !== 'undefined' && SUBCLASS_LEVEL[c.class]) || 3)) return false;
    }
    if (def.when && !def.when(c)) return false;
    return true;
  }
  // Total picks this character has at their level
  function choiceTotal(c, def) {
    c = normC(c);
    if (!choiceApplies(c, def)) return 0;
    const L = clampL(c);
    if (def.countFn) return Math.max(0, +def.countFn(c) || 0);
    if (def.countByLevel) return def.countByLevel[L - 1] || 0;
    return L >= (def.level || 1) ? (def.count || 1) : 0;
  }
  // The level a choice first appears (for sorting features)
  function choiceFirstLevel(def) {
    if (def.countByLevel) return def.countByLevel.findIndex(n => n > 0) + 1 || 1;
    if (def.id === 'fightingStyle') return 1;
    if (def.id === 'expertise') return 1;
    return def.level || 1;
  }
  function normChoices(c) {
    if (!c.choices || typeof c.choices !== 'object' || Array.isArray(c.choices)) c.choices = {};
    return c.choices;
  }
  // The picks stored for a choice (always an array)
  function choicePicks(c, defOrId) {
    const def = typeof defOrId === 'string' ? choiceDef(defOrId) : defOrId;
    if (!c || !def) return [];
    if (def.store === 'fightingStyles') return typeof fightingStylesOf === 'function' ? fightingStylesOf(c) : arr(c.fightingStyles);
    if (def.store === 'expertise') return arr(c.expertise);
    return arr(c.choices && c.choices[def.id]);
  }
  function choiceManual(c, defId) { return +(c?.choices?.manual?.[defId]) || 0; }
  function choiceMade(c, def) { return choicePicks(c, def).length + choiceManual(c, def.id); }
  function choiceValue(c, defId) { return choicePicks(c, defId)[0] || null; }
  function hasChoice(c, defId, optId) { return choicePicks(c, defId).includes(optId); }
  function hasInvocation(c, id) { return choiceApplies(c, choiceDef('invocations')) && hasChoice(c, 'invocations', id); }
  function hasMetamagic(c, id) { return hasChoice(c, 'metamagic', id); }
  function pactBoon(c) { return normC(c)?.class === 'warlock' && clampL(c) >= 3 ? choiceValue(c, 'pactBoon') : null; }
  function hasFeat(c, id) { return hasChoice(c, 'feats', id); }
  function featAbility(c, id) { return c?.choices?.featStats?.[id] || null; }
  function dragonAncestry(c) { const id = normC(c)?.race === 'dragonborn' && choiceValue(c, 'dragonAncestry'); return id ? (window.DRAGON_ANCESTRIES || []).find(d => d.id === id) || null : null; }

  // Picks owed at a level: [{def, total, made, owed}]. opts.includeOptional also lists optional ones.
  function choicesDue(c, level, opts) {
    if (!c) return [];
    const p = level ? Object.assign({}, c, { level }) : c;
    const out = [];
    DEFS().forEach(def => {
      if (def.optional && !(opts && opts.includeOptional)) return;
      const total = choiceTotal(p, def);
      if (!total) return;
      const made = choiceMade(p, def), owed = Math.max(0, total - made);
      if (owed > 0 || (opts && opts.all)) out.push({ def, total, made, owed });
    });
    return out;
  }
  // Everything still owed up to the character's current level (catch-up)
  function choicesOwed(c) { return choicesDue(c, clampL(c)); }
  function choicesOwedCount(c) { return choicesOwed(c).reduce((n, x) => n + x.owed, 0); }

  // ---- Prerequisites ----
  function spellName(id) { return (typeof SPELLS !== 'undefined' && SPELLS.find(s => s.id === id)?.name) || id; }
  function meetsPrereq(c, pr) {
    if (!pr) return { ok: true, why: '' };
    const why = [];
    if (pr.level && clampL(c) < pr.level) why.push('level ' + pr.level);
    if (pr.pact && pactBoon(c) !== pr.pact) why.push((window.PACT_BOONS || []).find(p => p.id === pr.pact)?.name || pr.pact);
    const have = typeof allSpellIds === 'function' ? allSpellIds(c) : arr(c.spells);
    const spellOk = !pr.spell || arr(pr.spell).some(id => have.includes(id));
    const subOk = !pr.sub || (arr(pr.sub).includes(c.subclass) && (typeof activeSub !== 'function' || activeSub(c)));
    const spellTxt = pr.spell ? 'the ' + arr(pr.spell).map(spellName).join(' or ') + ' spell' : '';
    if (pr.any) { if (!((pr.spell && spellOk) || (pr.sub && subOk))) why.push([spellTxt, arr(pr.sub).join(' or ')].filter(Boolean).join(' or ')); }
    else { if (!spellOk) why.push(spellTxt); if (!subOk) why.push(arr(pr.sub).join(' or ')); }
    if (pr.cls && !arr(pr.cls).includes(normC(c).class)) why.push(arr(pr.cls).join(' or '));
    if (pr.stat) Object.entries(pr.stat).forEach(([ab, n]) => { if ((c.stats?.[ab] || 10) < n) why.push(ABBR[ab] + ' ' + n); });
    if (pr.statAny && !Object.entries(pr.statAny).some(([ab, n]) => (c.stats?.[ab] || 10) >= n)) why.push(Object.entries(pr.statAny).map(([ab, n]) => ABBR[ab] + ' ' + n).join(' or '));
    if (pr.caster && !(typeof casterClass === 'function' ? casterClass(c)?.spellcaster : false)) why.push('the ability to cast spells');
    if (pr.invocation && !hasInvocation(c, pr.invocation)) why.push((window.INVOCATIONS || []).find(i => i.id === pr.invocation)?.name || pr.invocation);
    if (pr.test && !pr.test(c)) why.push(pr.testText || 'a special requirement');
    return { ok: !why.length, why: why.length ? 'Needs ' + why.join(', ') : '' };
  }
  // Every option with ok/why; `selected` are the picks being made right now
  function choiceOptionsAll(c, def, selected) {
    c = normC(c);
    const sel = arr(selected);
    let opts = [];
    try { opts = (def.optionsFn ? def.optionsFn(c) : def.options) || []; } catch (e) { opts = []; }
    // keep options that are already picked even if a list no longer offers them
    sel.forEach(id => { if (!opts.some(o => o.id === id)) { const o = (def.options || []).find(x => x.id === id); opts = opts.concat([o || { id, name: spellName(id), text: '' }]); } });
    const prof = n => typeof isSkillProficient === 'function' && isSkillProficient(c, n);
    return opts.map(o => {
      const r = meetsPrereq(c, o.prereq);
      let ok = r.ok, why = r.why;
      if (ok && def.skillChoice && !sel.includes(o.id) && prof(o.id)) { ok = false; why = 'Already proficient'; }
      return Object.assign({}, o, { ok, why });
    });
  }
  // Options the character can take now and hasn't yet
  function choiceOptions(c, defOrId) {
    const def = typeof defOrId === 'string' ? choiceDef(defOrId) : defOrId;
    if (!def) return [];
    const have = choicePicks(c, def);
    return choiceOptionsAll(c, def, []).filter(o => o.ok && !have.includes(o.id));
  }

  // ---- Saving picks ----
  function statChange(c, ab, d) {
    if (!c.stats) c.stats = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
    const before = Math.floor(((c.stats.con || 10) - 10) / 2);
    c.stats[ab] = Math.max(1, Math.min(d > 0 ? 20 : 30, (c.stats[ab] || 10) + d));
    const diff = Math.floor(((c.stats.con || 10) - 10) / 2) - before;
    if (diff && typeof c.maxHp === 'number') { c.maxHp = Math.max(1, c.maxHp + diff * clampL(c)); c.currentHp = Math.max(0, Math.min(c.maxHp, (+c.currentHp || 0) + diff * clampL(c))); }
  }
  // Replace the picks for one choice; runs side effects for what was added or removed
  function applyChoice(c, defId, picks) {
    const def = choiceDef(defId);
    if (!c || !def) return { added: [], removed: [] };
    let list = [...new Set(arr(picks))];
    if (def.single) list = list.slice(0, 1);
    const before = choicePicks(c, def);
    const added = list.filter(x => !before.includes(x)), removed = before.filter(x => !list.includes(x));
    if (def.store === 'fightingStyles') c.fightingStyles = list;
    else if (def.store === 'expertise') c.expertise = list;
    else {
      const ch = normChoices(c);
      if (!list.length) delete ch[def.id]; else ch[def.id] = def.single ? list[0] : list;
    }
    if (def.id === 'metamagic') c.metamagic = list;
    if (def.statChoice) { added.forEach(a => statChange(c, a, +1)); removed.forEach(a => statChange(c, a, -1)); }
    if (def.apply) def.apply(c, added, removed);
    return { added, removed };
  }
  function setChoiceManual(c, defId, n) {
    const ch = normChoices(c);
    ch.manual = Object.assign({}, ch.manual || {});
    if (n > 0) ch.manual[defId] = n; else delete ch.manual[defId];
    if (!Object.keys(ch.manual).length) delete ch.manual;
  }
  // Drop picks that no longer apply (class or race changed); reverses their side effects
  function pruneChoices(c) {
    DEFS().forEach(def => {
      if (def.store || choiceApplies(c, def)) return;
      if (choicePicks(c, def).length) applyChoice(c, def.id, []);
      if (choiceManual(c, def.id)) setChoiceManual(c, def.id, 0);
    });
    if (c.choices && c.choices.featStats) Object.keys(c.choices.featStats).forEach(f => { if (!hasFeat(c, f)) delete c.choices.featStats[f]; });
  }
  // A copy of the character with overrides (e.g. {level}) and pending picks applied, for previews and prereqs
  function previewChar(c, overrides, pending) {
    const v = JSON.parse(JSON.stringify(c || {}));
    Object.assign(v, overrides ? JSON.parse(JSON.stringify(overrides)) : {});
    Object.entries(pending || {}).forEach(([id, picks]) => applyChoice(v, id, picks));
    return v;
  }
  // Click on an option: toggles it in `pending` within the total
  function choiceToggle(pending, def, optId, total) {
    let cur = arr(pending[def.id]);
    if (cur.includes(optId)) cur = cur.filter(x => x !== optId);
    else if (def.single || total === 1) cur = [optId];
    else if (cur.length < total) cur = cur.concat([optId]);
    else if (typeof showLimitWarning === 'function') showLimitWarning(`You can choose ${total}. Untick one first.`);
    pending[def.id] = cur;
  }
  // After a change, drop pending picks whose prerequisites now fail (e.g. Thirsting Blade without the Blade)
  function cleanPending(c, overrides, pending) {
    for (let pass = 0; pass < 2; pass++) {
      const v = previewChar(c, overrides, pending);
      Object.keys(pending).forEach(id => {
        const def = choiceDef(id);
        if (!def) return;
        const all = choiceOptionsAll(v, def, pending[id]);
        pending[id] = arr(pending[id]).filter(x => { const o = all.find(a => a.id === x); return !o || !o.prereq || meetsPrereq(v, o.prereq).ok; });
      });
    }
    return pending;
  }

  // ---- What choices give the rest of the app ----
  // Skills from choices (shown as fixed proficiencies on the sheet)
  function choiceSkills(c) {
    if (!c) return [];
    const out = [];
    DEFS().forEach(def => { if (def.skillChoice && choiceApplies(c, def)) out.push(...choicePicks(c, def)); });
    if (hasInvocation(c, 'beguiling-influence')) out.push('Deception', 'Persuasion');
    return [...new Set(out)];
  }
  // Spells from choices that don't count against spells known (Tome cantrips, High Elf cantrip, Lore secrets, Chain familiar)
  function choiceSpells(c) {
    if (!c) return [];
    const out = [];
    ['highElfCantrip', 'tomeCantrips', 'loreSecrets'].forEach(id => { const d = choiceDef(id); if (d && choiceApplies(c, d)) out.push(...choicePicks(c, d)); });
    if (pactBoon(c) === 'chain') out.push('find-familiar');
    return out;
  }
  function castWord(sp) {
    const t = String(sp?.cast || '').toLowerCase();
    return /bonus/.test(t) ? 'Bonus action' : /reaction/.test(t) ? 'Reaction' : /action/.test(t) ? 'Action' : '';
  }
  // Chosen options as feature cards ({lvl, name, text, tag, src}); texts starting "Action:" become battle cards
  function choiceFeatures(c) {
    if (!c) return [];
    const out = [];
    DEFS().forEach(def => {
      if (def.store || def.statChoice || def.skillChoice || !choiceApplies(c, def)) return;
      if (['highElfCantrip', 'tomeCantrips', 'loreSecrets'].includes(def.id)) return;   // these show in the spell list
      const picks = choicePicks(c, def);
      if (!picks.length) return;
      const all = choiceOptionsAll(c, def, picks);
      picks.forEach(id => {
        const o = all.find(x => x.id === id) || { name: id, text: '' };
        if (def.arcanum) {
          const sp = typeof SPELLS !== 'undefined' && SPELLS.find(s => s.id === id);
          const w = castWord(sp);
          out.push({ lvl: choiceFirstLevel(def), name: `Mystic Arcanum (${def.arcanum}th)`, text: `${w ? w + ': c' : 'C'}ast ${sp?.name || id} once per long rest without a slot. ${sp?.desc || ''}`.trim(), tag: 'res', src: def.label, choice: def.id });
          return;
        }
        if (def.id === 'feats') {
          const ab = featAbility(c, id);
          out.push({ lvl: 4, name: o.name, text: o.text + (ab ? ` (you raised ${ABBR[ab]})` : ''), src: 'Feat', choice: def.id });
          return;
        }
        out.push({ lvl: choiceFirstLevel(def), name: def.id === 'dragonAncestry' ? o.name + ' dragon ancestry' : def.single && def.races ? def.label.replace(/^.*?: /, '') + ': ' + o.name : o.name, text: o.text, src: def.label.replace(/^.*?: /, ''), choice: def.id });
      });
    });
    return out;
  }
  // For the sheet: [{def, label, total, made, owed, manual, picks:[{id,name,text}]}]
  function choiceSummary(c) {
    if (!c) return [];
    return DEFS().map(def => {
      const total = choiceTotal(c, def);
      const picksIds = choicePicks(c, def);
      if (!total && !picksIds.length) return null;
      const all = choiceOptionsAll(c, def, picksIds);
      const picks = picksIds.map(id => all.find(o => o.id === id) || { id, name: id, text: '' });
      const manual = choiceManual(c, def.id);
      return { def, label: def.label, total, made: picks.length + manual, owed: def.optional ? 0 : Math.max(0, total - picks.length - manual), manual, picks };
    }).filter(Boolean);
  }

  // ---- Look ----
  function ensureChoiceStyles() {
    if (typeof document === 'undefined' || document.getElementById('chx-style')) return;
    const st = document.createElement('style');
    st.id = 'chx-style';
    st.textContent = `
.chx{padding:.75rem 0 .85rem;border-top:1px solid var(--c-line,rgba(0,0,0,.15));font-family:var(--f-body,inherit);font-size:var(--fs-md,16px);color:var(--c-text,inherit);text-align:left}
.chx:first-child{border-top:0}
.chx-head{display:flex;justify-content:space-between;align-items:baseline;gap:.6rem;flex-wrap:wrap}
.chx-title{font-size:var(--fs-lg,19px);font-weight:600}
.chx-count{font-size:var(--fs-xs,14px);color:var(--c-bronze-hi,#9a6b1f);white-space:nowrap}
.chx-count.done{color:var(--c-bonus,#2e7d4f)}
.chx-help{font-size:var(--fs-sm,15px);color:var(--c-muted,#666);margin:.15rem 0 .55rem;line-height:1.4}
.chx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:.4rem;max-height:300px;overflow-y:auto;padding:2px}
.chx-opt{all:unset;box-sizing:border-box;display:flex;flex-direction:column;gap:.15rem;padding:.5rem .75rem;border-radius:var(--r-md,12px);background:var(--c-surface-3,#f3ead8);box-shadow:inset 0 0 0 1px var(--c-line-2,rgba(0,0,0,.2));color:var(--c-text,#222);cursor:pointer;font-family:var(--f-body,inherit);text-align:left}
.chx-opt:hover:not([disabled]){box-shadow:inset 0 0 0 1px var(--c-bronze-hi,#9a6b1f)}
.chx-opt:focus-visible{outline:2px solid var(--c-bronze-hi,#9a6b1f);outline-offset:2px}
.chx-opt.on{background:color-mix(in srgb,var(--c-bronze,#8e6e45) 30%,var(--c-surface-3,#f3ead8));box-shadow:inset 0 0 0 1.5px var(--c-bronze-hi,#9a6b1f)}
.chx-opt[disabled]{opacity:.5;cursor:not-allowed}
.chx-opt.hide{display:none}
.chx-name{font-size:var(--fs-md,16px);font-weight:600;line-height:1.25}
.chx-opt.on .chx-name::before{content:"\\2713\\00a0";color:var(--c-bonus,#2e7d4f)}
.chx-text{font-size:var(--fs-xs,14px);color:var(--c-muted,#555);line-height:1.35}
.chx-why{font-size:var(--fs-xs,14px);color:var(--c-faint,#777);font-style:italic}
.chx-more{margin-top:.45rem}
.chx-more>summary{cursor:pointer;font-size:var(--fs-xs,14px);color:var(--c-muted,#666);padding:.2rem 0}
.chx-more .chx-grid{margin-top:.35rem}
.chx-tools{display:flex;gap:.5rem;align-items:center;flex-wrap:wrap;margin-top:.5rem;font-size:var(--fs-xs,14px);color:var(--c-muted,#666)}
.chx-link{all:unset;cursor:pointer;color:var(--c-bronze-hi,#9a6b1f);text-decoration:underline;text-underline-offset:2px;font-size:var(--fs-xs,14px)}
.chx-link:focus-visible{outline:2px solid var(--c-bronze-hi,#9a6b1f)}
.chx-filter{box-sizing:border-box;width:100%;max-width:280px;margin:0 0 .45rem;padding:.35rem .7rem;border-radius:var(--r-pill,999px);border:1px solid var(--c-line-2,#ccc);background:var(--c-surface-3,#fff);color:var(--c-text,#222);font-family:var(--f-body,inherit);font-size:var(--fs-xs,14px)}
.chx-empty{font-size:var(--fs-sm,15px);color:var(--c-muted,#666);font-style:italic;padding:.3rem 0}
.chx-banner{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:.4rem;margin-top:.4rem;padding:.3rem .85rem;border-radius:var(--r-pill,999px);background:color-mix(in srgb,var(--c-bronze,#8e6e45) 22%,transparent);box-shadow:inset 0 0 0 1px var(--c-bronze-hi,#9a6b1f);color:var(--c-text,#222);font-family:var(--f-body,inherit);font-size:var(--fs-sm,15px);cursor:pointer;max-width:100%}
.chx-banner:hover{background:color-mix(in srgb,var(--c-bronze,#8e6e45) 34%,transparent)}
.chx-banner:focus-visible{outline:2px solid var(--c-bronze-hi,#9a6b1f);outline-offset:2px}
.chx-sum{display:flex;flex-direction:column;gap:.35rem;margin-bottom:.6rem}
.chx-sumrow{display:flex;gap:.5rem;align-items:baseline;flex-wrap:wrap;font-size:var(--fs-sm,15px)}
.chx-sumlabel{color:var(--c-muted,#666);min-width:9em}
.chx-chip{display:inline-block;padding:.05rem .6rem;border-radius:var(--r-pill,999px);background:var(--c-surface-3,#eee);box-shadow:inset 0 0 0 1px var(--c-line-2,#ccc);font-size:var(--fs-xs,14px);margin:0 .25rem .2rem 0}
.chx-chip.owed{box-shadow:inset 0 0 0 1px var(--c-bronze-hi,#9a6b1f);color:var(--c-bronze-hi,#9a6b1f);font-style:italic}
#choices-modal{position:fixed;inset:0;z-index:4100;display:flex;align-items:center;justify-content:center;padding:1rem;background:color-mix(in srgb,var(--c-inset,#000) 78%,transparent);backdrop-filter:blur(3px)}
#choices-modal .chx-box{width:min(820px,100%);max-height:calc(100vh - 2rem);display:flex;flex-direction:column;border-radius:var(--r-lg,18px);background:radial-gradient(120% 60% at 50% 0%,var(--c-surface-2,#fbf5e8),var(--c-surface,#f4ead5) 60%);box-shadow:inset 0 0 0 1px var(--c-line-2,rgba(0,0,0,.2)),0 30px 80px rgba(0,0,0,.7);color:var(--c-text,#222);font-family:var(--f-body,inherit)}
#choices-modal .chx-dhead{padding:1rem 1.4rem .75rem;border-bottom:1px solid var(--c-line,#ddd);display:flex;justify-content:space-between;gap:1rem;align-items:flex-start}
#choices-modal .chx-dtitle{font-size:var(--fs-xl,22px);font-weight:600}
#choices-modal .chx-dsub{font-size:var(--fs-sm,15px);color:var(--c-muted,#666);margin-top:.15rem}
#choices-modal .chx-dbody{padding:.4rem 1.4rem 1rem;overflow-y:auto;flex:1 1 auto;min-height:0}
#choices-modal .chx-dfoot{padding:.75rem 1.4rem;border-top:1px solid var(--c-line,#ddd);display:flex;gap:.6rem;align-items:center;flex-wrap:wrap}
#choices-modal .chx-dfoot .btn-primary,#choices-modal .chx-dfoot .btn-secondary{width:auto;flex:none}
#choices-modal .chx-x{all:unset;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;cursor:pointer;color:var(--c-muted,#666);background:color-mix(in srgb,var(--c-text,#000) 6%,transparent);font-size:18px}
#choices-modal .chx-x:focus-visible{outline:2px solid var(--c-bronze-hi,#9a6b1f)}
`;
    document.head.appendChild(st);
  }

  // ---- The picker (used by level-up, the catch-up dialog and the creator) ----
  // c: the character as it will be (pending picks applied); selected: the picks being made;
  // onToggleName: global function called as fn(defId, optionId). opts: {total, manual, onManualName, filter}
  const _filters = {};
  function choicePickerHTML(c, def, selected, onToggleName, opts) {
    ensureChoiceStyles();
    opts = opts || {};
    const sel = arr(selected);
    const total = opts.total != null ? opts.total : choiceTotal(c, def);
    const manual = +opts.manual || 0;
    const all = choiceOptionsAll(c, def, sel);
    const ok = all.filter(o => o.ok || sel.includes(o.id)), locked = all.filter(o => !o.ok && !sel.includes(o.id));
    const full = sel.length + manual >= total;
    const q = (_filters[def.id] || '').toLowerCase();
    const btn = (o, dis) => {
      const on = sel.includes(o.id);
      const hide = q && !(o.name + ' ' + (o.text || '')).toLowerCase().includes(q) ? ' hide' : '';
      const disabled = dis || (!on && full && !(def.single || total === 1));
      return `<button type="button" class="chx-opt${on ? ' on' : ''}${hide}" aria-pressed="${on}" ${disabled ? 'disabled' : ''} data-def="${h(def.id)}" data-opt="${h(o.id)}"
        onclick="${onToggleName}(this.dataset.def,this.dataset.opt)"><span class="chx-name">${h(o.name)}</span>${o.text ? `<span class="chx-text">${h(o.text)}</span>` : ''}${o.why && !o.ok ? `<span class="chx-why">${h(o.why)}</span>` : ''}</button>`;
    };
    const count = `${sel.length + manual} / ${total} chosen`;
    return `<div class="chx" data-def="${h(def.id)}">
      <div class="chx-head"><span class="chx-title">${h(def.label)}</span><span class="chx-count${sel.length + manual >= total ? ' done' : ''}">${count}</span></div>
      ${def.help ? `<div class="chx-help">${h(def.help)}</div>` : ''}
      ${manual ? `<div class="chx-empty">${manual} marked as done by hand.${opts.onManualName ? ` <button type="button" class="chx-link" data-def="${h(def.id)}" onclick="${opts.onManualName}(this.dataset.def,0)">Undo</button>` : ''}</div>` : ''}
      ${all.length > 18 ? `<input class="chx-filter" type="search" placeholder="Search ${h(def.label.toLowerCase())}" value="${h(_filters[def.id] || '')}" data-def="${h(def.id)}" oninput="choiceFilter(this)" aria-label="Search">` : ''}
      ${ok.length ? `<div class="chx-grid">${ok.map(o => btn(o, false)).join('')}</div>` : `<div class="chx-empty">${h(def.emptyHint || 'Nothing to choose from yet.')}</div>`}
      ${locked.length ? `<details class="chx-more"><summary>Not available yet (${locked.length})</summary><div class="chx-grid">${locked.map(o => btn(o, true)).join('')}</div></details>` : ''}
      ${opts.extraHTML || ''}
      ${opts.onManualName && !manual && sel.length < total ? `<div class="chx-tools">Already sorted this out on paper or with Edit? <button type="button" class="chx-link" data-def="${h(def.id)}" onclick="${opts.onManualName}(this.dataset.def,${total - sel.length})">Mark as done by hand</button></div>` : ''}
    </div>`;
  }
  // Search box: hides options without re-rendering
  function choiceFilter(input) {
    const id = input.dataset.def, q = input.value.toLowerCase();
    _filters[id] = input.value;
    const sec = input.closest('.chx');
    sec && sec.querySelectorAll('.chx-opt').forEach(b => { b.classList.toggle('hide', !!q && !b.textContent.toLowerCase().includes(q)); });
  }
  // Keep scroll positions when a dialog is redrawn
  function keepScroll(root, redraw) {
    const pos = {};
    if (root) {
      root.querySelectorAll('[data-scroll-key], .chx-grid').forEach((el, i) => { pos['k' + i] = el.scrollTop; });
      const box = root.querySelector('.chx-dbody') || root.firstElementChild;
      pos.box = box ? box.scrollTop : 0;
    }
    const el = redraw();
    if (el) {
      el.querySelectorAll('[data-scroll-key], .chx-grid').forEach((g, i) => { if (pos['k' + i]) g.scrollTop = pos['k' + i]; });
      const box = el.querySelector('.chx-dbody') || el.firstElementChild;
      if (box && pos.box) box.scrollTop = pos.box;
    }
  }

  // ---- On the sheet ----
  function choicesBannerHTML(c) {
    const owed = choicesOwed(c);
    if (!owed.length) return '';
    ensureChoiceStyles();
    const txt = owed.map(o => `${o.def.label} (${o.owed})`).join(', ');
    return `<button type="button" class="chx-banner" onclick="openChoicesDialog('${h(c.id)}')" title="Choices from your race and class levels you haven't made yet">✦ Choose: ${h(txt)}</button>`;
  }
  // Compact list of what was chosen, with a button to change or catch up
  function choicesBlockHTML(c) {
    const sum = choiceSummary(c).filter(s => s.picks.length || s.owed || s.manual);
    if (!sum.length) return '';
    ensureChoiceStyles();
    const owed = sum.reduce((n, s) => n + s.owed, 0);
    return `<div class="chx-sum">
      ${sum.map(s => `<div class="chx-sumrow"><span class="chx-sumlabel">${h(s.label)}</span><span>${s.picks.map(p => `<span class="chx-chip" title="${h(p.text || '')}">${h(p.name)}</span>`).join('')}${s.manual ? `<span class="chx-chip" title="Marked as done by hand">${s.manual} by hand</span>` : ''}${s.owed ? `<span class="chx-chip owed">${s.owed} to choose</span>` : ''}</span></div>`).join('')}
      <div><button type="button" class="chx-link" onclick="openChoicesDialog('${h(c.id)}',{all:${owed ? 'false' : 'true'}})">${owed ? `Make ${owed} owed choice${owed > 1 ? 's' : ''}` : 'Change choices'}</button></div>
    </div>`;
  }

  // ---- The catch-up dialog ----
  let chx = null;
  function openChoicesDialog(charId, opts) {
    const c = typeof state !== 'undefined' && state.characters.find(x => x.id === charId);
    if (!c) return;
    const all = !!(opts && opts.all);
    chx = { charId, all, pending: {}, manual: {}, shown: [] };
    const list = choicesDue(c, clampL(c), { includeOptional: all, all });
    chx.shown = list.map(x => x.def.id);
    if (!chx.shown.length && !all) { chx.all = true; chx.shown = choicesDue(c, clampL(c), { includeOptional: true, all: true }).map(x => x.def.id); }
    chx.shown.forEach(id => { chx.pending[id] = choicePicks(c, id); chx.manual[id] = choiceManual(c, id); });
    renderChoicesDialog();
  }
  function renderChoicesDialog() {
    const c = chx && state.characters.find(x => x.id === chx.charId);
    if (!c) return;
    const old = document.getElementById('choices-modal');
    keepScroll(old, () => {
      if (old) old.remove();
      const v = previewChar(c, null, chx.pending);
      // a pick here can open another choice (Pact of the Tome → its cantrips)
      choicesDue(v, clampL(v), { includeOptional: chx.all, all: chx.all }).forEach(x => {
        if (!chx.shown.includes(x.def.id)) { chx.shown.push(x.def.id); chx.pending[x.def.id] = choicePicks(c, x.def.id); chx.manual[x.def.id] = choiceManual(c, x.def.id); }
      });
      const sections = chx.shown.map(id => choiceDef(id)).filter(d => d && choiceApplies(v, d) && choiceTotal(v, d) > 0)
        .map(d => choicePickerHTML(v, d, chx.pending[d.id], 'choicesDialogToggle', { total: choiceTotal(v, d), manual: chx.manual[d.id], onManualName: d.optional ? null : 'choicesDialogManual' })).join('');
      const cls = typeof CLASSES !== 'undefined' && CLASSES.find(x => x.id === c.class);
      const m = document.createElement('div');
      m.id = 'choices-modal';
      m.setAttribute('role', 'dialog');
      m.setAttribute('aria-modal', 'true');
      m.setAttribute('aria-label', 'Choices for ' + (c.name || 'character'));
      m.innerHTML = `<div class="chx-box">
        <div class="chx-dhead"><div><div class="chx-dtitle">Choices for ${h(c.name || 'your character')}</div>
          <div class="chx-dsub">${h(typeof getRace === 'function' ? getRace(c.race) : c.race)} ${h(cls?.name || c.class || '')} ${clampL(c)} · ${chx.all ? 'everything your race and class let you choose' : 'picks your race and levels give you that are not made yet'}</div></div>
          <button type="button" class="chx-x" onclick="closeChoicesDialog()" aria-label="Close">✕</button></div>
        <div class="chx-dbody">${sections || '<div class="chx-empty">Nothing to choose right now. New choices unlock here when you level up.</div>'}</div>
        <div class="chx-dfoot">
          ${chx.all ? '' : '<button type="button" class="chx-link" onclick="choicesDialogShowAll()">Show all my choices (to change one)</button>'}
          <span style="flex:1"></span>
          <button type="button" class="btn-secondary btn-sm" onclick="closeChoicesDialog()">Cancel</button>
          <button type="button" class="btn-primary btn-gold btn-sm" onclick="saveChoicesDialog()">Save choices</button>
        </div></div>`;
      m.addEventListener('click', e => { if (e.target === m) closeChoicesDialog(); });
      m.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); closeChoicesDialog(); } });
      document.body.appendChild(m);
      if (!old) setTimeout(() => m.querySelector('.chx-opt:not([disabled]), .btn-primary')?.focus(), 0);
      return m;
    });
  }
  function choicesDialogToggle(defId, optId) {
    const c = chx && state.characters.find(x => x.id === chx.charId);
    const def = choiceDef(defId);
    if (!c || !def) return;
    const v = previewChar(c, null, chx.pending);
    choiceToggle(chx.pending, def, optId, Math.max(1, choiceTotal(v, def) - (chx.manual[defId] || 0)));
    cleanPending(c, null, chx.pending);
    renderChoicesDialog();
  }
  function choicesDialogManual(defId, n) { if (!chx) return; chx.manual[defId] = +n || 0; renderChoicesDialog(); }
  function choicesDialogShowAll() {
    if (!chx) return;
    const c = state.characters.find(x => x.id === chx.charId);
    chx.all = true;
    choicesDue(previewChar(c, null, chx.pending), clampL(c), { includeOptional: true, all: true }).forEach(x => {
      if (!chx.shown.includes(x.def.id)) { chx.shown.push(x.def.id); chx.pending[x.def.id] = choicePicks(c, x.def.id); chx.manual[x.def.id] = choiceManual(c, x.def.id); }
    });
    renderChoicesDialog();
  }
  function closeChoicesDialog() { document.getElementById('choices-modal')?.remove(); chx = null; }
  function saveChoicesDialog() {
    const c = chx && state.characters.find(x => x.id === chx.charId);
    if (!c) return closeChoicesDialog();
    let n = 0;
    chx.shown.forEach(id => {
      const before = choicePicks(c, id).slice().sort().join('|'), after = arr(chx.pending[id]).slice().sort().join('|');
      if (before !== after) { applyChoice(c, id, chx.pending[id]); n++; }
      if ((chx.manual[id] || 0) !== choiceManual(c, id)) { setChoiceManual(c, id, chx.manual[id]); n++; }
    });
    const name = c.name;
    closeChoicesDialog();
    if (n) {
      if (typeof save === 'function') save();
      if (typeof renderCharacters === 'function') renderCharacters();
      if (typeof refreshSheets === 'function') refreshSheets();
    }
    if (typeof showLimitWarning === 'function') showLimitWarning(n ? `Choices saved for ${name}.` : 'Nothing changed.');
  }

  Object.assign(window, {
    asiLevelsFor, choiceDef, choiceApplies, choiceTotal, choicePicks, choiceMade, choiceManual, choiceValue, hasChoice, hasInvocation, hasMetamagic,
    pactBoon, hasFeat, featAbility, dragonAncestry, choicesDue, choicesOwed, choicesOwedCount, meetsPrereq, choiceOptionsAll, choiceOptions,
    applyChoice, setChoiceManual, pruneChoices, previewChar, choiceToggle, cleanPending, choiceSkills, choiceSpells, choiceFeatures,
    choiceSummary, choicePickerHTML, choiceFilter, keepScroll, choicesBannerHTML, choicesBlockHTML, ensureChoiceStyles,
    openChoicesDialog, choicesDialogToggle, choicesDialogManual, choicesDialogShowAll, closeChoicesDialog, saveChoicesDialog,
  });
})();
