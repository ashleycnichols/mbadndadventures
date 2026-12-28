// ============================================================
// ITEMS: magic items, the bag, coins, and "propose and confirm"
// (catalogue in js/items-data.js; see docs/rework/CONTRACT.md)
//
// Character fields (all optional, older characters keep working):
//   items: [{ uid, itemId, name, base?, spell?, qty?, equipped, attuned, custom?, note?, applied? }]
//     itemId: an ITEMS id ('custom' items carry their effects in custom)
//     base: the weapon / armour id for "+1 weapon", Flame Tongue, ...   spell: a SPELLS id for a scroll
//     applied: what equipping it changed in the Gear fields, so taking it off puts them back
//   coins: { cp, sp, ep, gp, pp }      inventory: the old free-text box, now "Other notes" in the bag
//   inventoryConverted: true once the text-to-items helper has been used
//
// Numbers: magic weapons / armour / shields drive the Gear fields (weapons, weaponBonus, armor,
// armorBonus, shield, shieldBonus). Everything else is read live through small hooks:
//   Items.acParts(c, ctx)  Items.score(c, ab, base)  Items.saveBonus(c, ab)  Items.spellBonus(c, 'attack'|'dc')
//   Items.walkSpeed(c, base)  Items.fly(c)  Items.weaponView(c, w)  Items.weaponExtra(c, w)  Items.weaponChips(c, w)
//   Items.ammoFor(c, w)  Items.cards(c)
// UI: Items.add(charId, itemId, opts)  Items.openPicker(charId)  Items.openBag(charId)  Items.bagSummary(c)
//     Items.give(charId, itemId, opts)  Items.openGivePicker(charId?)  Items.use(charId, uid)  Items.blockHTML(c)
// Offers: session/itemOffers/<id> { id, charId, itemId, name, base?, spell?, qty?, custom?, from, fromCharId?, returned?, at }
// ============================================================
(function () {
  const ABS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  const ABN = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
  const COINS = ['pp', 'gp', 'ep', 'sp', 'cp'];
  const CV = { cp: 1, sp: 10, ep: 50, gp: 100, pp: 1000 };
  const ATTUNE_MAX = 3;
  const WORN = ['ring', 'wondrous', 'wand', 'rod', 'staff', 'strahd'];

  const fn = n => typeof window[n] === 'function';
  const h = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const sign = n => (n >= 0 ? '+' : '−') + Math.abs(n);
  const N = v => (Number.isFinite(+v) ? Math.trunc(+v) : 0);
  const CAT = () => window.ITEMS || [];
  const WL = () => (typeof WEAPONS !== 'undefined' ? WEAPONS : []);
  const AL = () => (typeof ARMOR !== 'undefined' ? ARMOR : []);
  const SL = () => (typeof SPELLS !== 'undefined' ? SPELLS : []);
  const CL = () => (typeof CLASSES !== 'undefined' ? CLASSES : []);
  const RL = () => (typeof RACES !== 'undefined' ? RACES : []);
  const byId = id => CAT().find(x => x.id === id) || null;
  const charById = id => (typeof state !== 'undefined' && state.characters || []).find(c => c.id === id) || null;
  const weaponOf = v => { const s = String(v || '').trim().toLowerCase(); return WL().find(w => w.id === s || w.name.toLowerCase() === s) || null; };
  const armorName = id => (id === 'none' ? 'No armour' : !id ? 'Not set' : (AL().find(a => a.id === id) || {}).name || id);
  const spellOf = id => SL().find(s => s.id === id || String(s.name).toLowerCase() === String(id || '').toLowerCase()) || null;
  const uidNew = () => 'it' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const clone = o => JSON.parse(JSON.stringify(o));
  const isDM = () => typeof state !== 'undefined' && !!(state.currentUser && state.currentUser.isDM);
  const flash = msg => { if (fn('showLimitWarning')) showLimitWarning(msg); };

  // ---------- the character's items ----------
  function list(c) {
    const v = c && c.items;
    return (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : []).filter(Boolean);
  }
  function def(e) {
    if (!e) return null;
    if (e.custom) {
      const x = e.custom;
      return { id: 'custom', name: e.name || 'Custom item', kind: x.weapon ? 'weapon' : 'wondrous', custom: true, attune: !!x.attunement, desc: x.note || 'A custom item.', effects: x };
    }
    return byId(e.itemId);
  }
  const eff = d => (d && d.effects) || {};
  const equippable = d => !!d && !d.use && (!!(eff(d).weapon || eff(d).armor || eff(d).shield) || WORN.includes(d.kind) || d.custom);
  const isEquipped = (e, d) => equippable(d) && e.equipped !== false;
  const qtyOf = e => Math.max(0, N(e.qty == null ? 1 : e.qty));
  const stackKey = e => e.itemId + '|' + (e.spell || '') + '|' + (e.base || '');
  function clsId(c) { const k = String(c && c.class || '').toLowerCase(); const x = CL().find(y => y.id === k || String(y.name).toLowerCase() === k); return x ? x.id : k; }
  // a copy with class and race as ids (older data stores "Sorcerer", "Human")
  function rs(c) {
    const rk = String(c && c.race || '').toLowerCase(), r = RL().find(y => y.id === rk || String(y.name).toLowerCase() === rk);
    return Object.assign({}, c, { class: clsId(c), race: r ? r.id : c.race });
  }
  function reqCheck(c, d) {
    const r = d && d.requires;
    if (!r) return { ok: true };
    const id = clsId(c);
    if (r.class && !r.class.includes(id)) return { ok: false, why: 'Only a ' + r.class.map(k => (CL().find(x => x.id === k) || {}).name || k).join(' or ').toLowerCase() + ' can attune to ' + d.name + '.' };
    if (r.caster) { const cc = fn('casterClass') ? casterClass(rs(c)) : null; if (!cc || !cc.spellcaster) return { ok: false, why: 'Only a spellcaster can attune to ' + d.name + '.' }; }
    return { ok: true };
  }
  function active(c, e) {
    const d = def(e);
    if (!d || !isEquipped(e, d)) return false;
    if (d.attune && !e.attuned) return false;
    return reqCheck(c, d).ok;
  }
  const activeList = c => list(c).map(e => ({ e, d: def(e) })).filter(x => x.d && active(c, x.e));
  const attunedCount = c => list(c).filter(e => e.attuned && def(e) && def(e).attune).length;
  const label = (e, d) => e.name || (d && d.name) || 'Item';
  const baseOf = (e, d) => e.base || (eff(d).weapon && eff(d).weapon.base) || (eff(d).armor && eff(d).armor.base) || null;

  // The name an item gets once its base / spell is chosen: "+1 Longsword", "Flame Tongue (Scimitar)", "Spell scroll: Shield"
  function nameFor(d, base, spell) {
    if (!d) return 'Item';
    if (d.chooseSpell) { const s = spellOf(spell); return d.name + (s ? ': ' + s.name : ''); }
    const x = eff(d), bw = x.weapon && x.weapon.chooseBase && weaponOf(base), ba = x.armor && x.armor.chooseBase && AL().find(a => a.id === base);
    let m;
    if (bw && (m = d.id.match(/^weapon-(\d)$/))) return '+' + m[1] + ' ' + bw.name;
    if (ba && (m = d.id.match(/^armor-(\d)$/))) return '+' + m[1] + ' ' + ba.name.toLowerCase().replace(/^./, s => s.toUpperCase());
    if (ba) return d.name.replace(/ armour$/, '') + ' ' + ba.name.toLowerCase();
    if (bw) return d.name + ' (' + bw.name + ')';
    return d.name;
  }

  // ---------- summed effects of what is equipped / attuned ----------
  function sum(c) {
    const s = { ac: [], saves: [], spellAttack: [], spellDC: [], speed: 0, speedMin: 0, fly: null, setStat: {}, statPlus: {}, bracers: [], robe: null };
    activeList(c).forEach(({ e, d }) => {
      const x = eff(d), nm = label(e, d);
      if (x.ac) s.ac.push([nm, N(x.ac)]);
      if (x.saves) s.saves.push([nm, N(x.saves)]);
      if (x.spellAttack) s.spellAttack.push([nm, N(x.spellAttack)]);
      if (x.spellDC) s.spellDC.push([nm, N(x.spellDC)]);
      if (x.speed) s.speed += N(x.speed);
      if (x.speedMin) s.speedMin = Math.max(s.speedMin, N(x.speedMin));
      if (x.fly) s.fly = nm;
      Object.keys(x.setStat || {}).forEach(ab => { const v = N(x.setStat[ab]); if (!s.setStat[ab] || v > s.setStat[ab].v) s.setStat[ab] = { v, from: nm }; });
      Object.keys(x.statPlus || {}).forEach(ab => { const p = s.statPlus[ab] || (s.statPlus[ab] = { n: 0, from: [] }); p.n += N(x.statPlus[ab]); p.from.push(nm); });
      if (x.acIfNoArmorNoShield) s.bracers.push([nm, N(x.acIfNoArmorNoShield)]);
      if (x.acBaseNoArmor && (!s.robe || x.acBaseNoArmor > s.robe.base)) s.robe = { base: N(x.acBaseNoArmor), from: nm };
    });
    return s;
  }
  const total = arr => arr.reduce((t, p) => t + p[1], 0);

  // ---------- hooks used by js/characters.js, js/hand.js and js/sheet.js ----------
  function score(c, ab, base) {
    if (!list(c).length) return base;
    const s = sum(c);
    let v = base;
    const p = s.statPlus[ab];
    if (p && v < 20) v = Math.min(20, v + p.n);
    const st = s.setStat[ab];
    if (st && st.v > v) v = st.v;
    return v;
  }
  // where a score comes from, for tooltips: "Gauntlets of Ogre Power (base 8)"
  function scoreNote(c, ab) {
    const base = (c && c.stats && c.stats[ab]) || 10, v = score(c, ab, base);
    if (v === base) return '';
    const s = sum(c), st = s.setStat[ab], p = s.statPlus[ab];
    return (st && st.v === v ? st.from : p ? p.from.join(', ') : 'Magic items') + ' (your score is ' + base + ')';
  }
  function acParts(c, ctx) {
    if (!list(c).length) return [];
    ctx = ctx || {};
    const s = sum(c), out = s.ac.slice();
    const dex = fn('abilityMod') ? abilityMod(c, 'dex') : 0;
    if (!ctx.armoured && c.race !== 'tortle' && s.robe) {
      const now = (ctx.parts && ctx.parts[0] && ctx.parts[0][1]) || 10 + dex, want = s.robe.base + dex;
      if (want > now) out.push([s.robe.from + ' (' + s.robe.base + ' + DEX)', want - now]);
    }
    if (!ctx.armoured && !ctx.shield) s.bracers.forEach(p => out.push(p));
    return out;
  }
  const saveBonus = (c, ab) => (list(c).length ? total(sum(c).saves) : 0);
  const spellBonus = (c, kind) => (list(c).length ? total(sum(c)[kind === 'dc' ? 'spellDC' : 'spellAttack']) : 0);
  function walkSpeed(c, base) {
    if (!list(c).length) return base;
    const s = sum(c);
    let v = base + s.speed;
    if (s.speedMin && v < s.speedMin) v = s.speedMin;
    return v;
  }
  const fly = c => (list(c).length ? sum(c).fly : null);
  // active entries that are this weapon
  const weaponEntries = (c, w) => activeList(c).filter(({ e, d }) => eff(d).weapon && (weaponOf(baseOf(e, d)) || {}).id === (w && w.id));
  function weaponView(c, w) {
    if (!w || !list(c).length) return w;
    let out = w;
    weaponEntries(c, w).forEach(({ d }) => {
      const x = eff(d).weapon;
      if (x.finesse || x.damageType) out = Object.assign({}, out, x.finesse ? { finesse: true } : {}, x.damageType ? { type: x.damageType } : {});
    });
    return out;
  }
  function weaponExtra(c, w) {
    const ex = weaponEntries(c, w).filter(({ d }) => eff(d).weapon.extraDamage);
    return ex.length ? { text: ex.map(({ d }) => eff(d).weapon.extraDamage).join(' + '), from: ex.map(({ e, d }) => label(e, d)).join(', ') } : null;
  }
  function weaponChips(c, w) {
    return weaponEntries(c, w).filter(({ d }) => eff(d).weapon.extraIf).map(({ e, d }) => {
      const x = eff(d).weapon.extraIf;
      return { id: 'item-' + e.uid, label: x.label, small: x.small || label(e, d), dmg: x.dmg };
    });
  }
  const AMMO = { shortbow: 'arrows', longbow: 'arrows', 'light-crossbow': 'crossbow-bolts', 'hand-crossbow': 'crossbow-bolts', 'heavy-crossbow': 'crossbow-bolts', sling: 'sling-bullets', blowgun: 'blowgun-needles' };
  function ammoFor(c, w) {
    const id = w && AMMO[w.id];
    if (!id) return null;
    const es = list(c).filter(e => e.itemId === id);
    if (!es.length) return null;
    return { name: (byId(id) || {}).name || id, qty: es.reduce((t, e) => t + qtyOf(e), 0) };
  }
  // combat cards: equipped items with a card, and consumables you can use in a fight
  function cards(c) {
    const out = [], seen = new Set();
    activeList(c).forEach(({ e, d }) => {
      const k = eff(d).card;
      if (!k) return;
      out.push(Object.assign({ id: 'i-' + e.uid, cost: k.cost, name: k.name || label(e, d), roll: k.roll, foot: k.foot || '', add: k.add, what: k.what || h(d.desc || ''), icon: k.icon || 'sparkle', pri: 4 }, k.area ? { area: k.area } : {}));
    });
    list(c).forEach(e => {
      const d = def(e);
      if (!d || !d.use || d.use.ammo || !qtyOf(e) || !/^(action|bonus)$/.test(d.use.cost || '') || seen.has(stackKey(e))) return;
      seen.add(stackKey(e));
      const n = list(c).filter(x => stackKey(x) === stackKey(e)).reduce((t, x) => t + qtyOf(x), 0);
      out.push({ id: 'u-' + e.uid, cost: d.use.cost, name: label(e, d), roll: d.use.heal ? 'Heal ' + d.use.heal : (d.use.text.split(/[.:]/)[0] || '').slice(0, 34), foot: n + ' in your bag',
        add: h(d.use.text) + (d.use.cost === 'action' ? ' In a fight this takes your action.' : '') + ' <button type="button" class="hand-btn" onclick="Items.use(\'' + h(c.id) + '\',\'' + h(e.uid) + '\')">' + (d.kind === 'potion' ? 'Drink one now' : 'Use one now') + '</button>',
        what: h(d.desc || '') + ' Using it here takes one out of your bag.', icon: d.use.heal ? 'heart' : d.kind === 'scroll' ? 'note' : 'sparkle', pri: d.use.heal ? 3 : 7 });
    });
    return out;
  }

  // ---------- changing the Gear fields when a magic weapon / armour / shield goes on or off ----------
  function applyFields(t, e) {
    const d = def(e), x = eff(d), rec = {};
    if (x.weapon) {
      const w = weaponOf(baseOf(e, d));
      if (w) {
        t.weapons = Array.isArray(t.weapons) ? t.weapons : Object.values(t.weapons || {});
        if (!t.weapons.some(v => (weaponOf(v) || {}).id === w.id)) { t.weapons.push(w.id); rec.addedWeapon = w.id; }
        if (N(x.weapon.bonus)) { t.weaponBonus = Object.assign({}, t.weaponBonus || {}); rec.wbPrev = N(t.weaponBonus[w.id]); t.weaponBonus[w.id] = N(x.weapon.bonus); }
      }
    }
    if (x.armor) {
      const base = baseOf(e, d);
      if (base) { rec.armorPrev = t.armor || ''; rec.abPrev = N(t.armorBonus); t.armor = base; if (N(x.armor.bonus)) t.armorBonus = N(x.armor.bonus); else delete t.armorBonus; }
    }
    if (x.shield) { rec.shieldPrev = !!t.shield; rec.sbPrev = N(t.shieldBonus); t.shield = true; if (N(x.shield.bonus)) t.shieldBonus = N(x.shield.bonus); else delete t.shieldBonus; }
    if (Object.keys(rec).length) e.applied = rec; else delete e.applied;
  }
  function unapplyFields(t, e) {
    const d = def(e), x = eff(d), rec = e.applied || {};
    if (x.weapon) {
      const w = weaponOf(baseOf(e, d));
      if (w) {
        if (N(x.weapon.bonus)) {
          t.weaponBonus = Object.assign({}, t.weaponBonus || {});
          const prev = N(rec.wbPrev);
          if (prev) t.weaponBonus[w.id] = prev; else delete t.weaponBonus[w.id];
          if (!Object.keys(t.weaponBonus).length) delete t.weaponBonus;
        }
        if (rec.addedWeapon) {
          const ws = Array.isArray(t.weapons) ? t.weapons : Object.values(t.weapons || {});
          const i = ws.findIndex(v => (weaponOf(v) || {}).id === w.id);
          if (i >= 0) ws.splice(i, 1);
          t.weapons = ws;
        }
      }
    }
    if (x.armor && 'armorPrev' in rec) { if (rec.armorPrev) t.armor = rec.armorPrev; else delete t.armor; if (N(rec.abPrev)) t.armorBonus = N(rec.abPrev); else delete t.armorBonus; }
    else if (x.armor && N(x.armor.bonus)) delete t.armorBonus;
    if (x.shield) { if ('shieldPrev' in rec) t.shield = !!rec.shieldPrev; if (N(rec.sbPrev)) t.shieldBonus = N(rec.sbPrev); else delete t.shieldBonus; }
    delete e.applied;
  }

  // Constitution changes move max HP (and current HP) by the change in modifier × level
  function withHp(t, f) {
    const mod = () => (fn('abilityMod') ? abilityMod(rs(t), 'con') : 0);
    const b = mod();
    f();
    const diff = (mod() - b) * (N(t.level) || 1);
    if (diff) { t.maxHp = Math.max(1, (+t.maxHp || 1) + diff); t.currentHp = Math.max(0, Math.min(t.maxHp, (+t.currentHp || 0) + diff)); }
  }

  // One change to the item list. op: {kind:'add', entry} | {kind:'remove', uid, qty?} | {kind:'equip', uid, value} | {kind:'attune', uid, value} | {kind:'qty', uid, delta}
  function mutate(t, op) {
    withHp(t, () => {
      const items = list(t);
      t.items = items;
      const was = new Map(items.map(e => [e, active(t, e)]));
      const gone = [];
      const find = uid => items.find(e => e.uid === uid);
      const isArmourish = (e, k) => { const d = def(e); return d && eff(d)[k] && isEquipped(e, d); };
      const takeOffOthers = e => ['armor', 'shield'].forEach(k => { if (isArmourish(e, k)) items.forEach(o => { if (o !== e && isArmourish(o, k)) o.equipped = false; }); });
      if (op.kind === 'add') {
        const ne = Object.assign({}, op.entry);
        const d = def(ne);
        const same = d && d.stack ? items.find(o => stackKey(o) === stackKey(ne)) : null;
        if (same) same.qty = qtyOf(same) + Math.max(1, qtyOf(ne));
        else { items.push(ne); was.set(ne, false); takeOffOthers(ne); }
      } else if (op.kind === 'remove') {
        const e = find(op.uid);
        if (e) {
          if (op.qty && qtyOf(e) > op.qty) e.qty = qtyOf(e) - op.qty;
          else { items.splice(items.indexOf(e), 1); gone.push(e); }
        }
      } else if (op.kind === 'equip') {
        const e = find(op.uid);
        if (e) { e.equipped = !!op.value; if (op.value) takeOffOthers(e); }
      } else if (op.kind === 'attune') {
        const e = find(op.uid);
        if (e) e.attuned = !!op.value;
      } else if (op.kind === 'qty') {
        const e = find(op.uid);
        if (e) { e.qty = Math.max(0, qtyOf(e) + N(op.delta)); const d = def(e); if (!e.qty && !(d && d.use && d.use.ammo)) { items.splice(items.indexOf(e), 1); gone.push(e); } }
      }
      // take off first (puts the old Gear values back), then put on
      gone.forEach(e => { if (was.get(e)) unapplyFields(t, e); });
      items.forEach(e => { if (was.get(e) && !active(t, e)) unapplyFields(t, e); });
      items.forEach(e => { if (!was.get(e) && active(t, e)) applyFields(t, e); });
      if (!items.length) delete t.items;
    });
    return t;
  }

  // ---------- numbers before / after, for "This will change" ----------
  function snapshot(c0) {
    const c = rs(c0), out = new Map();
    const put = (k, label, v) => { if (v !== null && v !== undefined && v !== '') out.set(k, { label, v: String(v) }); };
    const tr = f => { try { return f(); } catch (e) { return null; } };
    put('ac', 'AC', tr(() => calcAC(c)));
    ABS.forEach(ab => put('s-' + ab, ABN[ab], tr(() => (fn('abilityScore') ? abilityScore(c, ab) : c.stats[ab]) + ' (' + sign(abilityMod(c, ab)) + ')')));
    ABS.forEach(ab => put('v-' + ab, ABN[ab] + ' save', tr(() => sign(saveBonus_(c, ab)))));
    const ws = [...new Set((Array.isArray(c.weapons) ? c.weapons : Object.values(c.weapons || {})).map(v => weaponOf(v)).filter(Boolean))];
    ws.forEach(w => put('w-' + w.id, w.name, tr(() => { const a = weaponAttack(c, w); return sign(a.atk) + ' to hit, ' + a.dmg + (a.extra ? ' + ' + a.extra : ''); })));
    put('sa', 'Spell attack', tr(() => (fn('spellAttackBonus') && spellAttackBonus(c) != null ? sign(spellAttackBonus(c)) : null)));
    put('sd', 'Spell save DC', tr(() => (fn('spellSaveDC') ? spellSaveDC(c) : null)));
    put('sp', 'Speed', tr(() => raceSpeedText(c)));
    put('hp', 'Max HP', c.maxHp);
    put('at', 'Attunement', attunedCount(c) + ' of ' + ATTUNE_MAX);
    return out;
  }
  const saveBonus_ = (c, ab) => (fn('saveBonus') ? window.saveBonus(c, ab) : 0);
  function diffRows(a, b) {
    const rows = [];
    const keys = [...new Set([...a.keys(), ...b.keys()])];
    keys.forEach(k => { const x = a.get(k), y = b.get(k); if ((x && x.v) !== (y && y.v)) rows.push({ label: (y || x).label, from: x ? x.v : '—', to: y ? y.v : '—' }); });
    return rows;
  }
  // what changes in the Gear block, in words
  function gearLines(c, t) {
    const out = [];
    const ids = v => (Array.isArray(v) ? v : Object.values(v || {})).map(x => (weaponOf(x) || {}).id).filter(Boolean);
    const wa = ids(c.weapons), wb = ids(t.weapons);
    wb.filter(x => !wa.includes(x)).forEach(x => out.push('Adds ' + weaponOf(x).name + ' to your weapons.'));
    wa.filter(x => !wb.includes(x)).forEach(x => out.push('Takes ' + weaponOf(x).name + ' off your weapons.'));
    const wbA = c.weaponBonus || {}, wbB = t.weaponBonus || {};
    [...new Set([...Object.keys(wbA), ...Object.keys(wbB)])].forEach(k => { if (N(wbA[k]) !== N(wbB[k]) && weaponOf(k)) out.push('Gear: ' + weaponOf(k).name + ' magic bonus +' + N(wbA[k]) + ' → +' + N(wbB[k]) + '.'); });
    if ((c.armor || '') !== (t.armor || '')) out.push('Gear: armour ' + armorName(c.armor) + ' → ' + armorName(t.armor) + '.');
    if (N(c.armorBonus) !== N(t.armorBonus)) out.push('Gear: magic armour +' + N(c.armorBonus) + ' → +' + N(t.armorBonus) + '.');
    if (!!c.shield !== !!t.shield) out.push(t.shield ? 'Gear: you carry a shield.' : 'Gear: no shield.');
    if (N(c.shieldBonus) !== N(t.shieldBonus)) out.push('Gear: magic shield +' + N(c.shieldBonus) + ' → +' + N(t.shieldBonus) + '.');
    return out;
  }
  // things to warn about once the change is made
  function warnings(c, t, op) {
    const w = [], block = [];
    if (attunedCount(t) > ATTUNE_MAX) block.push('Attunement is full (' + attunedCount(c) + ' of ' + ATTUNE_MAX + '). End your attunement to another item first. You can still carry this one without attuning.');
    list(t).forEach(e => {
      const d = def(e);
      if (!d) return;
      const isNew = op.kind === 'add' ? stackKey(e) === stackKey(op.entry) : e.uid === op.uid;
      if (!isNew) return;
      const rq = reqCheck(t, d);
      if (d.attune && !rq.ok) w.push(rq.why + ' Its magic won\'t count for ' + (t.name || 'this character') + '.');
      if (d.attune && isEquipped(e, d) && !e.attuned && rq.ok) w.push(label(e, d) + ' needs attunement: its magic does nothing until you attune to it.');
      if (!active(t, e)) return;
      const x = eff(d), bd = fn('acBreakdown') ? acBreakdown(rs(t)) : { armoured: false };
      if (x.acIfNoArmorNoShield && (bd.armoured || t.shield)) w.push(label(e, d) + ' only works with no armour and no shield, so it adds nothing now.' + (bd.source === 'guess' ? ' (Your armour is not set in Gear, so the class guess counts as armour. Choose "No armour" there if you wear none.)' : ''));
      if (x.acBaseNoArmor && bd.armoured) w.push(label(e, d) + ' only helps when you wear no armour.');
      if (x.armor) {
        const a = AL().find(y => y.id === t.armor), str = fn('abilityScore') ? abilityScore(rs(t), 'str') : (t.stats || {}).str;
        if (a && a.str && !x.armor.mithral && str < a.str) w.push(a.name + ' needs Strength ' + a.str + ': with ' + str + ' your speed drops by 10 ft.');
        if (a && a.stealth && !x.armor.mithral) w.push(a.name + ': disadvantage on Stealth checks.');
      }
      if (x.weapon) {
        const wp = weaponOf(baseOf(e, d));
        if (wp) { try { if (!weaponAttack(rs(t), wp).proficient) w.push((t.name || 'This character') + ' is not proficient with ' + wp.name.toLowerCase() + 's: no proficiency bonus to hit.'); } catch (er) { /* ignore */ } }
      }
    });
    return { w, block };
  }

  // ---------- saving ----------
  let bagFor = null;   // charId of the open bag, so it can redraw
  function commit() {
    if (fn('save')) save();
    try { if (fn('refreshSheets')) refreshSheets(); } catch (e) { /* sheet not open */ }
    if (window.Session && Session.emit) Session.emit('chars', state.characters);
    redrawOpen();
  }
  const redrawers = new Set();
  function redrawOpen() { redrawers.forEach(f => { try { f(); } catch (e) { console.warn('Items redraw', e); } }); }

  // ---------- dialogs ----------
  const stack = [];
  function dialog(title, cls) {
    const ov = document.createElement('div');
    ov.className = 'modal-overlay open it-overlay';
    ov.style.zIndex = String(4200 + stack.length * 10);
    ov.innerHTML = '<div class="modal it-modal ' + (cls || '') + '" role="dialog" aria-modal="true" aria-label="' + h(title) + '"><div class="modal-header"><h2>' + h(title) + '</h2>' +
      '<button type="button" class="modal-close" data-x aria-label="Close">✕</button></div><div class="modal-body"></div><div class="modal-footer"></div></div>';
    document.body.appendChild(ov);
    const d = {
      ov, body: ov.querySelector('.modal-body'), foot: ov.querySelector('.modal-footer'), titleEl: ov.querySelector('h2'), prev: document.activeElement, onClose: null, redraw: null,
      close() {
        if (!ov.isConnected) return;
        ov.remove(); stack.splice(stack.indexOf(d), 1);
        if (d.redraw) redrawers.delete(d.redraw);
        if (d.onClose) d.onClose();
        if (d.prev && document.body.contains(d.prev)) d.prev.focus();
      },
      focusFirst() { const f = d.body.querySelector('[autofocus],input:not([type=hidden]):not([disabled]),select,textarea,button:not([disabled])') || d.foot.querySelector('button'); f && f.focus(); },
    };
    ov.addEventListener('mousedown', e => { if (e.target === ov) d.close(); });
    ov.querySelector('[data-x]').onclick = () => d.close();
    stack.push(d);
    return d;
  }
  document.addEventListener('keydown', e => {
    if (!stack.length) return;
    const d = stack[stack.length - 1];
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); d.close(); return; }
    if (e.key === 'Tab') {
      const f = [...d.ov.querySelectorAll('button,input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter(x => !x.disabled && x.offsetParent !== null);
      if (!f.length) return;
      if (!d.ov.contains(document.activeElement)) { e.preventDefault(); f[0].focus(); return; }
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  }, true);
  // write HTML only when it changed, so a button under the mouse is not replaced
  function put(el, html) { if (el && el._itHTML !== html) { el.innerHTML = html; el._itHTML = html; } }
  // re-render a dialog part, keeping focus on the same control (data-k)
  function keepFocus(root, draw) {
    const a = document.activeElement, k = a && root.contains(a) ? a.getAttribute('data-k') : null;
    const sel = a && k && 'selectionStart' in a ? [a.selectionStart, a.selectionEnd] : null;
    draw();
    if (k) { const n = root.querySelector('[data-k="' + CSS.escape(k) + '"]'); if (n) { n.focus(); if (sel && n.setSelectionRange) try { n.setSelectionRange(sel[0], sel[1]); } catch (e) { /* number inputs */ } } }
  }

  // Options for a chosen base
  function baseChoices(d) {
    const x = eff(d);
    if (x.weapon && x.weapon.chooseBase) return { kind: 'weapon', list: WL().filter(w => !x.weapon.bases || x.weapon.bases.includes(w.id)).map(w => [w.id, w.name]) };
    if (x.armor && x.armor.chooseBase) return { kind: 'armour', list: AL().filter(a => !x.armor.types || x.armor.types.includes(a.type)).map(a => [a.id, a.name + ' (' + a.type + ', AC ' + a.ac + ')']) };
    return null;
  }
  function defaultBase(c, d) {
    const bc = baseChoices(d);
    if (!bc) return null;
    if (bc.kind === 'weapon') { const have = (c.weapons || []).map(v => (weaponOf(v) || {}).id).find(id => bc.list.some(o => o[0] === id)); return have || null; }
    return bc.list.some(o => o[0] === c.armor) ? c.armor : null;
  }

  // ---------- PROPOSE AND CONFIRM ----------
  // op as in mutate(); opts: { title, offer, confirmLabel, onDone, extraBody }
  function propose(charId, op, opts) {
    opts = opts || {};
    const c0 = charById(charId);
    if (!c0) return;
    const d0 = op.kind === 'add' ? def(op.entry) : def(list(c0).find(e => e.uid === op.uid));
    if (!d0) return;
    const st = { base: op.entry && op.entry.base || null, spell: op.entry && op.entry.spell || null, qty: op.entry ? Math.max(1, qtyOf(op.entry)) : 1,
      attune: op.entry ? op.entry.attuned !== false : false, equip: op.entry ? op.entry.equipped !== false : true };
    if (op.kind === 'add') {
      if (!st.base) st.base = defaultBase(c0, d0);
      if (d0.attune) st.attune = op.entry.attuned !== undefined ? !!op.entry.attuned : attunedCount(c0) < ATTUNE_MAX && reqCheck(c0, d0).ok;
    }
    const verb = { add: opts.offer ? 'Take' : 'Add', remove: 'Remove', equip: op.value ? 'Equip' : 'Unequip', attune: op.value ? 'Attune to' : 'End attunement to', qty: 'Change' }[op.kind];
    const dlg = dialog(opts.title || (verb + ' ' + (op.kind === 'add' ? nameFor(d0, st.base, st.spell) : label(list(c0).find(e => e.uid === op.uid), d0))), 'it-propose');
    const realOp = () => {
      if (op.kind !== 'add') return op;
      const e = Object.assign({}, op.entry, { uid: op.entry.uid || uidNew(), itemId: op.entry.itemId, name: op.entry.custom ? op.entry.name : nameFor(d0, st.base, st.spell) });
      if (st.base) e.base = st.base; else delete e.base;
      if (st.spell) e.spell = st.spell; else delete e.spell;
      if (d0.stack || !equippable(d0)) e.qty = st.qty; else delete e.qty;
      e.equipped = equippable(d0) ? !!st.equip : false;
      e.attuned = !!(d0.attune && st.attune && e.equipped);
      if (!d0.attune) delete e.attuned;
      return { kind: 'add', entry: e };
    };
    const draw = () => {
      const c = charById(charId);
      if (!c) { dlg.close(); return; }
      const bc = op.kind === 'add' ? baseChoices(d0) : null;
      const needBase = !!bc && !st.base, needSpell = op.kind === 'add' && d0.chooseSpell && !spellOf(st.spell);
      const ro = realOp();
      const t = mutate(clone(c), ro);
      const rows = needBase || needSpell ? [] : diffRows(snapshot(c), snapshot(t));
      const gl = needBase || needSpell ? [] : gearLines(c, t);
      const wr = needBase || needSpell ? { w: [], block: [] } : warnings(c, t, ro);
      if (needBase) wr.block.push('Pick the ' + bc.kind + ' first.');
      if (needSpell) wr.block.push('Pick the spell on the scroll first.');
      if (op.kind === 'add' && d0.attune && !st.attune && attunedCount(c) >= ATTUNE_MAX) wr.w.unshift('Attunement is full (' + attunedCount(c) + ' of ' + ATTUNE_MAX + '): you can carry it, but to use its magic end your attunement to another item first.');
      let top = '';
      if (opts.offer) top += '<p class="it-lead">' + h(opts.offer.from || 'The DM') + ' ' + (opts.offer.returned ? 'handed back to' : 'gave') + ' ' + h(c.name || 'you') + ': <b>' + h(nameFor(d0, st.base, st.spell)) + (st.qty > 1 ? ' ×' + st.qty : '') + '</b>.</p>';
      top += '<p class="it-desc">' + h(d0.desc || '') + (eff(d0).note ? ' <span class="it-note">' + h(eff(d0).note) + '</span>' : '') + '</p>';
      if (!built) {
        built = true;
        let ctlHTML = '';
        if (op.kind === 'add') {
        const ctl = [];
        if (bc) ctl.push('<label class="it-field"><span>Which ' + bc.kind + '?</span><select data-k="base" class="parchment-input"><option value="">Choose…</option>' + bc.list.map(o => '<option value="' + h(o[0]) + '"' + (o[0] === st.base ? ' selected' : '') + '>' + h(o[1]) + '</option>').join('') + '</select></label>');
        if (d0.chooseSpell) ctl.push('<label class="it-field"><span>Spell on the scroll</span><input data-k="spell" class="parchment-input" list="it-spells" value="' + h((spellOf(st.spell) || {}).name || '') + '" placeholder="Type a spell name"></label>' + spellDatalist());
        if ((d0.stack || !equippable(d0)) && !opts.offer) ctl.push('<label class="it-field it-narrow"><span>How many</span><input data-k="qty" type="number" min="1" max="999" class="parchment-input" value="' + st.qty + '"></label>');
        if (equippable(d0)) ctl.push('<label class="it-check"><input type="checkbox" data-k="equip"' + (st.equip ? ' checked' : '') + '> ' + (eff(d0).armor || eff(d0).shield ? 'Wear it now' : eff(d0).weapon ? 'Ready it (add to weapons)' : 'Wear it now') + '</label>');
        if (d0.attune) ctl.push('<label class="it-check"><input type="checkbox" data-k="attune"' + (st.attune ? ' checked' : '') + (st.equip ? '' : ' disabled') + '> Attune now <small>(' + attunedCount(c) + ' of ' + ATTUNE_MAX + ' used)</small></label>');
        if (ctl.length) ctlHTML = '<div class="it-controls">' + ctl.join('') + '</div>';
        }
        dlg.body.innerHTML = '<div data-part="top"></div>' + ctlHTML + '<div data-part="dyn"></div>';
      }
      let html = '<h3 class="it-h">This will change</h3>';
      if (rows.length) html += '<table class="it-diff"><tbody>' + rows.map(r => '<tr><th scope="row">' + h(r.label) + '</th><td class="it-from">' + h(r.from) + '</td><td aria-hidden="true">→</td><td class="it-to">' + h(r.to) + '</td></tr>').join('') + '</tbody></table>';
      else if (!needBase && !needSpell) html += '<p class="it-muted">No numbers on the sheet change.</p>';
      if (gl.length) html += '<ul class="it-lines">' + gl.map(x => '<li>' + h(x) + '</li>').join('') + '</ul>';
      if (wr.w.length || wr.block.length) html += '<ul class="it-warn">' + wr.block.map(x => '<li class="is-block">' + h(x) + '</li>').join('') + wr.w.map(x => '<li>' + h(x) + '</li>').join('') + '</ul>';
      if (opts.extraBody) html += opts.extraBody;
      const lost = opts.offer && opts.offer.returned;
      if (lost && st.dropAsk) html += '<ul class="it-warn"><li class="is-block">This was handed back to you. If you drop it, it is gone for good. Click "Yes, drop it" to confirm.</li></ul>';
      keepFocus(dlg.ov, () => {
        put(dlg.body.querySelector('[data-part="top"]'), top);
        put(dlg.body.querySelector('[data-part="dyn"]'), html);
        put(dlg.foot, '<span></span><span class="it-foot-r">' + (opts.offer ? '<button type="button" class="btn-secondary" data-act="decline">' + (lost ? (st.dropAsk ? 'Yes, drop it' : 'Drop it') : 'Decline') + '</button><button type="button" class="btn-secondary" data-act="later">Not now</button>' : '<button type="button" class="btn-secondary" data-act="cancel">Cancel</button>') +
          '<button type="button" class="btn-primary" data-k="ok" data-act="ok"' + (wr.block.length ? ' disabled' : '') + '>' + h(opts.confirmLabel || 'Confirm') + '</button></span>');
      });
      const at = dlg.body.querySelector('[data-k="attune"]');
      if (at) { at.disabled = !st.equip; at.checked = !!st.attune; }
    };
    let built = false;
    // update while typing (not only on blur), so the first click on Confirm counts
    const onCtl = e => {
      const k = e.target.getAttribute('data-k');
      if (!k) return;
      if (k === 'qty') {
        const n = Math.floor(N(e.target.value));
        if (!(n >= 1)) { if (e.type === 'change') e.target.value = st.qty; return; }
        st.qty = Math.min(999, n);
      } else if (k === 'spell') {
        const s = spellOf(e.target.value), id = s ? s.id : null;
        if (id === st.spell) return;
        st.spell = id;
      } else if (e.type === 'input') return;
      if (k === 'base') st.base = e.target.value || null;
      if (k === 'equip') { st.equip = e.target.checked; if (!st.equip) st.attune = false; }
      if (k === 'attune') st.attune = e.target.checked;
      draw();
      if (dlg.titleEl && op.kind === 'add') dlg.titleEl.textContent = verb + ' ' + nameFor(d0, st.base, st.spell);
    };
    dlg.body.addEventListener('input', onCtl);
    dlg.body.addEventListener('change', onCtl);
    dlg.foot.addEventListener('click', e => {
      const a = e.target.closest('[data-act]');
      if (!a) return;
      const act = a.getAttribute('data-act');
      if (act === 'cancel' || act === 'later') return dlg.close();
      if (act === 'decline') {
        if (opts.offer && opts.offer.returned && !st.dropAsk) { st.dropAsk = true; draw(); return; }
        declineOffer(opts.offer); dlg.close(); return;
      }
      if (act === 'ok') {
        const c = charById(charId);
        if (!c) return dlg.close();
        mutate(c, realOp());
        if (opts.offer) deleteOffer(opts.offer.id);
        commit();
        dlg.close();
        if (opts.onDone) opts.onDone();
      }
    });
    dlg.redraw = draw; redrawers.add(draw);
    draw();
    dlg.focusFirst();
    return dlg;
  }
  let spellDL = null;
  function spellDatalist() {
    if (!spellDL) spellDL = '<datalist id="it-spells">' + SL().slice().sort((a, b) => a.level - b.level || a.name.localeCompare(b.name)).map(s => '<option value="' + h(s.name) + '">' + (s.level ? 'Level ' + s.level : 'Cantrip') + '</option>').join('') + '</datalist>';
    return spellDL;
  }

  // ---------- public: add / remove / toggles ----------
  function add(charId, itemId, o) {
    o = o || {};
    const entry = Object.assign({ itemId: o.custom ? 'custom' : itemId }, o.custom ? { custom: o.custom, name: o.name || 'Custom item' } : {},
      o.base ? { base: o.base } : {}, o.spell ? { spell: o.spell } : {}, o.qty ? { qty: o.qty } : {}, o.equipped === false ? { equipped: false } : {}, o.attuned !== undefined ? { attuned: o.attuned } : {});
    if (!def(entry)) { flash('Unknown item.'); return; }
    return propose(charId, { kind: 'add', entry }, { offer: o.offer, onDone: o.onDone, confirmLabel: o.offer ? 'Take it' : 'Confirm' });
  }
  const removeItem = (charId, uid, qty) => propose(charId, { kind: 'remove', uid, qty }, { confirmLabel: 'Remove' });
  function toggleEquip(charId, uid) { const c = charById(charId), e = list(c).find(x => x.uid === uid); if (e) propose(charId, { kind: 'equip', uid, value: !isEquipped(e, def(e)) }); }
  function toggleAttune(charId, uid) { const c = charById(charId), e = list(c).find(x => x.uid === uid); if (e) propose(charId, { kind: 'attune', uid, value: !e.attuned }); }
  // quick, no dialog: ammo −1 / +1 (no numbers change)
  function bump(charId, uid, delta) {
    const c = charById(charId);
    if (!c) return;
    mutate(c, { kind: 'qty', uid, delta });
    commit();
  }

  // ---------- picker ----------
  // mode 'add' (to charId) or 'give' (DM gives to charId, or picks who)
  function openPicker(charId, mode) {
    mode = mode || 'add';
    const c = charById(charId);
    const title = mode === 'give' ? 'Give an item' + (c ? ' to ' + (c.name || 'this character') : '') : 'Add an item' + (c ? ' to ' + (c.name || 'your bag') : '');
    const dlg = dialog(title, 'it-picker');
    const st = { q: '', kind: '' };
    const kinds = window.ITEM_KINDS || {};
    const draw = () => {
      const q = st.q.trim().toLowerCase();
      const items = CAT().filter(d => (!st.kind || d.kind === st.kind) && (!q || (d.name + ' ' + (d.desc || '')).toLowerCase().includes(q)));
      const groups = Object.keys(kinds).map(k => [k, items.filter(d => d.kind === k)]).filter(g => g[1].length);
      keepFocus(dlg.ov, () => {
        dlg.body.innerHTML = '<div class="it-search"><input data-k="q" type="search" class="search-input" placeholder="Search items: ring, potion, +1, rope…" value="' + h(st.q) + '" aria-label="Search items">' +
          '<select data-k="kind" class="parchment-input" aria-label="Kind of item"><option value="">All kinds</option>' + Object.keys(kinds).map(k => '<option value="' + k + '"' + (st.kind === k ? ' selected' : '') + '>' + h(kinds[k]) + '</option>').join('') + '</select></div>' +
          '<div class="it-pick-list">' + (groups.length ? groups.map(([k, arr]) => '<div class="it-pick-group"><h3 class="it-h">' + h(kinds[k]) + '</h3>' + arr.map(d =>
            '<button type="button" class="it-pick-row" data-pick="' + h(d.id) + '"><span class="it-pick-n">' + h(d.name) + '</span><span class="it-pick-m">' + h([d.rarity, d.attune ? 'attunement' : '', effectText(d)].filter(Boolean).join(' · ')) + '</span><span class="it-pick-d">' + h(d.desc || '') + '</span></button>').join('') + '</div>').join('')
            : '<p class="it-muted">Nothing matches. Make a custom item instead.</p>') + '</div>';
        dlg.foot.innerHTML = '<button type="button" class="btn-secondary" data-act="custom">Custom item…</button><span class="it-foot-r"><button type="button" class="btn-secondary" data-act="cancel">Close</button></span>';
      });
    };
    dlg.body.addEventListener('input', e => { if (e.target.getAttribute('data-k') === 'q') { st.q = e.target.value; draw(); } });
    dlg.body.addEventListener('change', e => { if (e.target.getAttribute('data-k') === 'kind') { st.kind = e.target.value; draw(); } });
    dlg.body.addEventListener('click', e => {
      const b = e.target.closest('[data-pick]');
      if (!b) return;
      const id = b.getAttribute('data-pick');
      if (mode === 'give') return giveConfirm(charId, id, dlg);
      dlg.close();
      add(charId, id);
    });
    dlg.foot.addEventListener('click', e => {
      const a = e.target.closest('[data-act]');
      if (!a) return;
      if (a.getAttribute('data-act') === 'cancel') return dlg.close();
      if (a.getAttribute('data-act') === 'custom') { dlg.close(); customForm(charId, mode); }
    });
    draw();
    dlg.body.querySelector('[data-k="q"]').focus();
  }
  function effectText(d, e) {
    const x = eff(d), b = [];
    if (x.weapon) { if (N(x.weapon.bonus)) b.push(sign(N(x.weapon.bonus)) + ' attack and damage'); if (x.weapon.extraDamage) b.push('+' + x.weapon.extraDamage); if (x.weapon.extraIf) b.push(x.weapon.extraIf.label); }
    if (x.armor && N(x.armor.bonus)) b.push('+' + N(x.armor.bonus) + ' AC');
    if (x.shield) b.push('+' + (2 + N(x.shield.bonus)) + ' AC');
    if (x.ac) b.push(sign(N(x.ac)) + ' AC');
    if (x.saves) b.push(sign(N(x.saves)) + ' saves');
    Object.keys(x.setStat || {}).forEach(ab => b.push(ab.toUpperCase() + ' ' + x.setStat[ab]));
    Object.keys(x.statPlus || {}).forEach(ab => b.push('+' + x.statPlus[ab] + ' ' + ab.toUpperCase()));
    if (x.acIfNoArmorNoShield) b.push('+' + x.acIfNoArmorNoShield + ' AC unarmoured');
    if (x.acBaseNoArmor) b.push('AC ' + x.acBaseNoArmor + ' + DEX unarmoured');
    if (x.spellAttack) b.push(sign(N(x.spellAttack)) + ' spell attack');
    if (x.spellDC) b.push(sign(N(x.spellDC)) + ' spell DC');
    if (x.speed) b.push(sign(N(x.speed)) + ' ft speed');
    if (x.speedMin) b.push('speed at least ' + x.speedMin + ' ft');
    if (x.fly) b.push('fly');
    if (d.use && d.use.heal) b.push('heals ' + d.use.heal);
    return b.join(', ');
  }

  // ---------- custom item form ----------
  function customForm(charId, mode) {
    const dlg = dialog('Custom item', 'it-propose');
    const num = (k, lab) => '<label class="it-field it-narrow"><span>' + lab + '</span><input data-k="' + k + '" type="number" min="-5" max="10" class="parchment-input" value="0"></label>';
    dlg.body.innerHTML = '<p class="it-desc">Make an item the catalogue doesn\'t have. Leave a box at 0 if it doesn\'t do that.</p>' +
      '<div class="it-controls"><label class="it-field"><span>Name</span><input data-k="name" class="parchment-input" maxlength="60" placeholder="e.g. Ring of the Raven"></label>' +
      num('ac', 'AC +') + num('saves', 'All saves +') + num('spellAttack', 'Spell attack +') + num('spellDC', 'Spell DC +') +
      '<label class="it-field it-narrow"><span>Speed + (ft)</span><input data-k="speed" type="number" step="5" min="-30" max="60" class="parchment-input" value="0"></label></div>' +
      '<div class="it-controls"><label class="it-field"><span>Weapon (attack and damage)</span><select data-k="wbase" class="parchment-input"><option value="">None</option>' + WL().map(w => '<option value="' + w.id + '">' + h(w.name) + '</option>').join('') + '</select></label>' + num('wbonus', 'Weapon +') + '</div>' +
      '<div class="it-controls"><label class="it-field"><span>Sets an ability score</span><select data-k="ab" class="parchment-input"><option value="">None</option>' + ABS.map(a => '<option value="' + a + '">' + ABN[a] + '</option>').join('') + '</select></label>' +
      '<label class="it-field it-narrow"><span>to</span><input data-k="abv" type="number" min="1" max="30" class="parchment-input" value="19"></label>' +
      '<label class="it-check"><input type="checkbox" data-k="attunement"> Needs attunement</label></div>' +
      '<label class="it-field"><span>Note (what else it does)</span><textarea data-k="note" class="parchment-input" rows="2" maxlength="300"></textarea></label>';
    dlg.foot.innerHTML = '<span></span><span class="it-foot-r"><button type="button" class="btn-secondary" data-act="cancel">Cancel</button><button type="button" class="btn-primary" data-act="ok">Next: review</button></span>';
    const val = k => dlg.body.querySelector('[data-k="' + k + '"]');
    dlg.foot.addEventListener('click', e => {
      const a = e.target.closest('[data-act]');
      if (!a) return;
      if (a.getAttribute('data-act') === 'cancel') return dlg.close();
      const name = val('name').value.trim();
      if (!name) { val('name').focus(); flash('Give the item a name first.'); return; }
      const x = {};
      ['ac', 'saves', 'spellAttack', 'spellDC', 'speed'].forEach(k => { const n = N(val(k).value); if (n) x[k] = n; });
      const wb = val('wbase').value, wn = N(val('wbonus').value);
      if (wb) x.weapon = { bonus: wn, chooseBase: true };
      if (val('ab').value) x.setStat = { [val('ab').value]: Math.max(1, Math.min(30, N(val('abv').value) || 19)) };
      if (val('attunement').checked) x.attunement = true;
      const note = val('note').value.trim();
      if (note) x.note = note.slice(0, 300);
      dlg.close();
      if (mode === 'give') give(charId, 'custom', { custom: x, name, base: wb || undefined });
      else add(charId, 'custom', { custom: x, name, base: wb || undefined });
    });
    dlg.focusFirst();
  }

  // ---------- DM gives an item: an offer the player reviews ----------
  function give(charId, itemId, o) {
    o = o || {};
    const c = charById(charId);
    if (!c || !window.Session) return;
    const d = o.custom ? { name: o.name } : byId(itemId);
    if (!d) return;
    const id = Session.newId('io');
    const offer = { id, charId, itemId: o.custom ? 'custom' : itemId, name: o.name || nameFor(d, o.base, o.spell), from: o.from || (isDM() ? 'The DM' : (state.currentUser && state.currentUser.name) || 'Someone'), at: Date.now() };
    ['base', 'spell', 'qty', 'custom', 'fromCharId', 'returned'].forEach(k => { if (o[k] !== undefined && o[k] !== null && o[k] !== '') offer[k] = o[k]; });
    Session.set('itemOffers/' + id, offer);
    if (!o.quiet) flash((offer.returned ? 'Handed back to ' : 'Offered to ') + (c.name || 'them') + ': ' + offer.name + '. They confirm it on their screen.');
    return id;
  }
  function giveConfirm(charId, itemId, pickDlg) {
    const d = byId(itemId);
    if (!d) return;
    const dlg = dialog('Give ' + d.name, 'it-propose');
    const chars = (state.characters || []).slice();
    const st = { to: charId || (chars[0] && chars[0].id), base: '', spell: '', qty: 1 };
    const bc = baseChoices(d);
    dlg.body.innerHTML = '<p class="it-desc">' + h(d.desc || '') + '</p><div class="it-controls">' +
        '<label class="it-field"><span>To</span><select data-k="to" class="parchment-input">' + chars.map(x => '<option value="' + h(x.id) + '"' + (x.id === st.to ? ' selected' : '') + '>' + h(x.name || 'Unnamed') + (x.player ? ' (' + h(x.player) + ')' : '') + '</option>').join('') + '</select></label>' +
        (bc ? '<label class="it-field"><span>Which ' + bc.kind + '?</span><select data-k="base" class="parchment-input"><option value="">Let the player choose</option>' + bc.list.map(o => '<option value="' + h(o[0]) + '"' + (o[0] === st.base ? ' selected' : '') + '>' + h(o[1]) + '</option>').join('') + '</select></label>' : '') +
        (d.chooseSpell ? '<label class="it-field"><span>Spell on the scroll</span><input data-k="spell" class="parchment-input" list="it-spells" value="' + h((spellOf(st.spell) || {}).name || '') + '"></label>' + spellDatalist() : '') +
        (d.stack || !equippable(d) ? '<label class="it-field it-narrow"><span>How many</span><input data-k="qty" type="number" min="1" max="999" class="parchment-input" value="' + st.qty + '"></label>' : '') +
        '</div><div data-part="dyn"></div>';
    const draw = () => keepFocus(dlg.ov, () => {
      put(dlg.body.querySelector('[data-part="dyn"]'), '<p class="it-muted">The player sees "' + h(nameFor(d, st.base, st.spell)) + (st.qty > 1 ? ' ×' + st.qty : '') + '" on their screen, reviews what changes and confirms.</p>');
      put(dlg.foot, '<span></span><span class="it-foot-r"><button type="button" class="btn-secondary" data-act="cancel">Cancel</button><button type="button" class="btn-primary" data-act="ok"' + (st.to ? '' : ' disabled') + '>Give</button></span>');
    });
    const onCtl = e => {
      const k = e.target.getAttribute('data-k');
      if (k === 'qty') { const n = Math.floor(N(e.target.value)); if (!(n >= 1)) { if (e.type === 'change') e.target.value = st.qty; return; } st.qty = Math.min(999, n); }
      else if (k === 'spell') { const s = spellOf(e.target.value); st.spell = s ? s.id : ''; }
      else if (e.type === 'input') return;
      if (k === 'to') st.to = e.target.value;
      if (k === 'base') st.base = e.target.value;
      draw();
    };
    dlg.body.addEventListener('input', onCtl);
    dlg.body.addEventListener('change', onCtl);
    dlg.foot.addEventListener('click', e => {
      const a = e.target.closest('[data-act]');
      if (!a) return;
      if (a.getAttribute('data-act') === 'cancel') return dlg.close();
      give(st.to, itemId, { base: st.base || undefined, spell: st.spell || undefined, qty: st.qty > 1 ? st.qty : undefined });
      dlg.close();
      if (pickDlg) pickDlg.close();
    });
    draw();
    dlg.focusFirst();
  }
  const openGivePicker = charId => openPicker(charId || null, 'give');

  // offers coming in
  let offers = {}, offOffers = null, toastEl = null;
  const reviewing = new Set();
  function startOffers() {
    if (offOffers || !window.fbOn || typeof state === 'undefined' || !state.campaignId || !window.Session) return;
    offOffers = window.fbOn(Session.path('itemOffers'), v => { offers = v || {}; renderToast(); redrawOpen(); });
  }
  const deleteOffer = id => { if (id && window.Session) Session.set('itemOffers/' + id, null); delete offers[id]; renderToast(); };
  function declineOffer(o) {
    if (!o) return;
    deleteOffer(o.id);
    // a party member's gift goes back to them (it already left their bag)
    if (o.fromCharId && !o.returned && charById(o.fromCharId)) {
      const c = charById(o.charId);
      give(o.fromCharId, o.itemId, { base: o.base, spell: o.spell, qty: o.qty, custom: o.custom, name: o.name, from: (c && c.name) || 'Someone', returned: true, quiet: true });
    }
  }
  function myOffer(o) {
    if (!o || !o.charId || isDM() || !window.Session) return false;
    if (Session.isMine(o.charId)) return true;
    const c = charById(o.charId);
    return !Session.myCharIds().length && !!c && fn('isMine') && isMine(c);
  }
  const pendingFor = charId => Object.values(offers || {}).filter(o => o && o.charId === charId);
  function renderToast() {
    const mine = Object.values(offers || {}).filter(o => myOffer(o) && !reviewing.has(o.id)).sort((a, b) => (a.at || 0) - (b.at || 0));
    if (!toastEl) {
      if (!mine.length) return;
      toastEl = document.createElement('div');
      toastEl.className = 'it-toast';
      toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
      toastEl.addEventListener('click', e => { const b = e.target.closest('[data-offer]'); if (b) reviewOffer(b.getAttribute('data-offer')); });
    }
    if (!mine.length) { toastEl.hidden = true; toastEl.innerHTML = ''; return; }
    const o = mine[0], c = charById(o.charId);
    toastEl.innerHTML = '<span>' + h(o.from || 'The DM') + ' ' + (o.returned ? 'handed back to ' : 'gave ') + h((c && c.name) || 'you') + ': <b>' + h(o.name || 'an item') + (N(o.qty) > 1 ? ' ×' + N(o.qty) : '') + '</b>' +
      (mine.length > 1 ? ' <small>(' + (mine.length - 1) + ' more)</small>' : '') + '</span><button type="button" class="btn-primary btn-sm" data-offer="' + h(o.id) + '">Review</button>';
    toastEl.hidden = false;
  }
  function reviewOffer(id) {
    const o = offers[id];
    if (!o) return;
    if (!charById(o.charId)) return;
    const entry = { itemId: o.itemId };
    ['base', 'spell', 'qty', 'custom', 'name'].forEach(k => { if (o[k] !== undefined) entry[k] = o[k]; });
    if (!def(entry)) { flash('This item is not in the catalogue on this laptop.'); return; }
    const dl = propose(o.charId, { kind: 'add', entry }, { offer: o, confirmLabel: 'Take it' });
    if (dl) { reviewing.add(id); dl.onClose = () => { reviewing.delete(id); renderToast(); }; renderToast(); }
  }

  // ---------- give to a party member (moves it) ----------
  function giveToParty(charId, uid) {
    const c = charById(charId), e = list(c).find(x => x.uid === uid), d = def(e);
    if (!e || !d) return;
    const others = (state.characters || []).filter(x => x.id !== charId);
    if (!others.length) { flash('Nobody else in the party to give it to.'); return; }
    const dlg = dialog('Give ' + label(e, d), 'it-propose');
    const st = { to: others[0].id, qty: qtyOf(e) || 1 };
    dlg.body.innerHTML = '<div class="it-controls"><label class="it-field"><span>Give to</span><select data-k="to" class="parchment-input">' + others.map(x => '<option value="' + h(x.id) + '"' + (x.id === st.to ? ' selected' : '') + '>' + h(x.name || 'Unnamed') + '</option>').join('') + '</select></label>' +
      (qtyOf(e) > 1 ? '<label class="it-field it-narrow"><span>How many (of ' + qtyOf(e) + ')</span><input data-k="qty" type="number" min="1" max="' + qtyOf(e) + '" class="parchment-input" value="' + st.qty + '"></label>' : '') + '</div><div data-part="dyn"></div>';
    const draw = () => {
      const cc = charById(charId);
      if (!cc || !list(cc).some(x => x.uid === uid)) { dlg.close(); return; }
      const t = mutate(clone(cc), { kind: 'remove', uid, qty: st.qty });
      const rows = diffRows(snapshot(cc), snapshot(t)), gl = gearLines(cc, t);
      keepFocus(dlg.ov, () => {
        put(dlg.body.querySelector('[data-part="dyn"]'), '<p class="it-muted">It leaves ' + h(cc.name || 'your') + '\'s bag now. ' + h((charById(st.to) || {}).name || 'They') + ' gets a message to take it; if they decline, it comes back.</p>' +
          '<h3 class="it-h">This will change for ' + h(cc.name || 'you') + '</h3>' +
          (rows.length ? '<table class="it-diff"><tbody>' + rows.map(r => '<tr><th scope="row">' + h(r.label) + '</th><td class="it-from">' + h(r.from) + '</td><td aria-hidden="true">→</td><td class="it-to">' + h(r.to) + '</td></tr>').join('') + '</tbody></table>' : '<p class="it-muted">No numbers on the sheet change.</p>') +
          (gl.length ? '<ul class="it-lines">' + gl.map(x => '<li>' + h(x) + '</li>').join('') + '</ul>' : ''));
        put(dlg.foot, '<span></span><span class="it-foot-r"><button type="button" class="btn-secondary" data-act="cancel">Cancel</button><button type="button" class="btn-primary" data-act="ok">Give</button></span>');
      });
    };
    const onCtl = ev => {
      const k = ev.target.getAttribute('data-k');
      if (k === 'qty') { const n = Math.floor(N(ev.target.value)); if (!(n >= 1)) { if (ev.type === 'change') ev.target.value = st.qty; return; } st.qty = Math.min(qtyOf(e), n); }
      else if (ev.type === 'input') return;
      if (k === 'to') st.to = ev.target.value;
      draw();
    };
    dlg.body.addEventListener('input', onCtl);
    dlg.body.addEventListener('change', onCtl);
    dlg.foot.addEventListener('click', ev => {
      const a = ev.target.closest('[data-act]');
      if (!a) return;
      if (a.getAttribute('data-act') === 'cancel') return dlg.close();
      const cc = charById(charId), ee = list(cc).find(x => x.uid === uid);
      if (!ee) return dlg.close();
      const n = def(ee).stack || !equippable(def(ee)) ? Math.min(qtyOf(ee), st.qty) : 1;
      mutate(cc, { kind: 'remove', uid, qty: qtyOf(ee) > n ? n : undefined });
      commit();
      give(st.to, ee.itemId, { base: ee.base, spell: ee.spell, qty: n > 1 ? n : undefined, custom: ee.custom, name: ee.name, from: cc.name || 'A friend', fromCharId: cc.id, quiet: true });
      flash('Gave ' + (ee.name || 'it') + (n > 1 ? ' ×' + n : '') + ' to ' + ((charById(st.to) || {}).name || 'them') + '.');
      dlg.close();
    });
    draw();
    dlg.focusFirst();
  }

  // ---------- using things ----------
  function inCombat(charId) {
    try { const cb = window.Session && Session.combat(); return !!(cb && cb.on && (cb.order || []).some(o => o && o.charId === charId)); } catch (e) { return false; }
  }
  function use(charId, uid) {
    const c = charById(charId), e = list(c).find(x => x.uid === uid), d = def(e);
    if (!e || !d || !d.use) return;
    if (window.Hand && Hand.close) Hand.close();
    if (d.use.ammo) { bump(charId, uid, -1); return; }
    const u = d.use, fight = inCombat(charId), cost = fight && /^(action|bonus|reaction)$/.test(u.cost || '') ? u.cost : null;
    const usedAlready = cost && window.Session ? !!Session.used(charId)[cost] : false;
    const costWord = { action: 'action', bonus: 'bonus action', reaction: 'reaction' }[cost];
    const dlg = dialog((d.kind === 'potion' ? 'Drink ' : d.kind === 'scroll' ? 'Read ' : 'Use ') + label(e, d), 'it-propose');
    let card = null;
    if (u.scroll) {
      const sp = spellOf(e.spell);
      if (sp && window.Hand && Hand.build) { try { card = Hand.build(Object.assign({}, c, { spells: [sp.id], weapons: [], items: [] })).find(x => x.id === 's-' + sp.id); } catch (er) { card = null; } }
    }
    let spellCost = null;
    if (card) spellCost = fight ? card.cost : null;
    const realCost = u.scroll ? spellCost : cost;
    const realUsed = realCost && window.Session ? !!Session.used(charId)[realCost] : usedAlready;
    // a healing spell on a scroll gets the same "type the total" box as a potion
    const healDice = u.heal || (card && /^Heals\s+/.test(card.roll || '') ? String(card.roll).replace(/^Heals\s+/, '') : null);
    let html = '<p class="it-desc">' + h(u.text) + '</p>';
    if (u.scroll) {
      const sp = spellOf(e.spell), cls = sp && Array.isArray(sp.classes) ? sp.classes : null, mine = clsId(c);
      if (cls && mine && !cls.includes(mine)) html += '<p class="it-cost">' + h(sp.name) + ' is not on the ' + h((c.class || mine)) + ' spell list. By the rules you normally can\'t read it; the DM decides.</p>';
    }
    if (healDice) {
      html += '<label class="it-field it-narrow"><span>Roll <b>' + h(healDice) + '</b> on your dice and type the total</span><input data-k="heal" type="number" min="1" max="200" class="parchment-input" autofocus></label>' +
        '<p class="it-muted">' + h(c.name || 'You') + ' has ' + c.currentHp + ' of ' + c.maxHp + ' HP. Healing stops at the maximum.</p>';
    }
    if (u.scroll) {
      const sp = spellOf(e.spell);
      html += sp ? '<div class="it-scroll"><h3 class="it-h">' + h(sp.name) + (sp.level ? ' · level ' + sp.level : ' · cantrip') + '</h3>' + (card ? '<p><b>' + h(card.roll) + '</b></p><p>' + card.add + '</p>' : '<p>' + h(sp.desc || '') + '</p>') + '<p class="it-muted">' + h(sp.detail || '') + '</p></div>'
        : '<p class="it-warn-p">This scroll has no spell set. Ask the DM what it is.</p>';
    }
    if (fight && realCost) html += '<p class="it-cost">In this fight it takes your <b>' + ({ action: 'action', bonus: 'bonus action', reaction: 'reaction' }[realCost]) + '</b>' + (d.kind === 'potion' ? ' (drinking a potion is an action in the 2014 rules)' : '') + '. It will be marked used.</p>';
    if (realUsed) html += '<ul class="it-warn"><li>Your ' + h({ action: 'action', bonus: 'bonus action', reaction: 'reaction' }[realCost]) + ' is already used this turn. Only go ahead if the DM agrees (Action Surge gives you another action).</li></ul>';
    html += '<p class="it-muted">' + (qtyOf(e) > 1 ? 'You have ' + qtyOf(e) + '; one will be used up.' : 'This is your last one.') + '</p>';
    dlg.body.innerHTML = html;
    dlg.foot.innerHTML = '<span></span><span class="it-foot-r"><button type="button" class="btn-secondary" data-act="cancel">Cancel</button><button type="button" class="btn-primary" data-act="ok">' +
      (realUsed ? 'Use anyway' : d.kind === 'potion' ? 'Drink it' : u.scroll ? 'Cast it' : 'Use one') + '</button></span>';
    void costWord;
    dlg.body.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.getAttribute('data-k') === 'heal') { ev.preventDefault(); const ok = dlg.foot.querySelector('[data-act="ok"]'); if (ok) ok.click(); } });
    dlg.foot.addEventListener('click', ev => {
      const a = ev.target.closest('[data-act]');
      if (!a) return;
      if (a.getAttribute('data-act') === 'cancel') return dlg.close();
      const cc = charById(charId), ee = list(cc).find(x => x.uid === uid);
      if (!ee) return dlg.close();
      let msg = (label(ee, d)) + ' used.';
      if (healDice) {
        const inp = dlg.body.querySelector('[data-k="heal"]'), n = N(inp && inp.value);
        if (!n || n < 1) { inp && inp.focus(); flash('Type the total you rolled first.'); return; }
        const before = cc.currentHp;
        if (fn('applyHpChange')) applyHpChange(cc, 1, n);
        else cc.currentHp = Math.min(cc.maxHp, (+cc.currentHp || 0) + n);
        msg = (cc.name || 'You') + (d.kind === 'potion' ? ' drinks ' : ' uses ') + label(ee, d) + ': +' + (cc.currentHp - before) + ' HP (' + cc.currentHp + ' of ' + cc.maxHp + ').';
      }
      mutate(cc, { kind: 'qty', uid, delta: -1 });
      if (fight && realCost && window.Session && Session.setUsed) Session.setUsed(charId, { [realCost]: true });
      commit();
      flash(msg);
      dlg.close();
    });
    dlg.focusFirst();
  }

  // ---------- coins ----------
  function coinsOf(c) { const x = (c && c.coins) || {}; const o = {}; COINS.forEach(k => { o[k] = Math.max(0, N(x[k])); }); return o; }
  // "-15gp +3 sp", "15 gp", "2pp 5gp" -> { gp:-15, sp:3 }
  function parseCoins(s) {
    const out = {};
    let any = false, sgn = 1;
    String(s || '').toLowerCase().replace(/gold pieces?|gold/g, 'gp').replace(/silver pieces?|silver/g, 'sp').replace(/copper pieces?|copper/g, 'cp').replace(/platinum pieces?|platinum/g, 'pp').replace(/electrum pieces?|electrum/g, 'ep')
      .replace(/([+\-−]?)\s*(\d+)\s*(cp|sp|ep|gp|pp)\b/g, (m, sg, n, k) => { if (sg) sgn = sg === '+' ? 1 : -1; out[k] = (out[k] || 0) + sgn * N(n); any = true; return ''; });
    return any ? out : null;
  }
  // add / spend, making change from other coins when one kind runs out
  function spendCoins(coins, deltas) {
    const c = Object.assign({}, coins), notes = [];
    let changed = false;
    COINS.forEach(k => { if (deltas[k] > 0) c[k] += deltas[k]; });
    const asc = ['cp', 'sp', 'ep', 'gp', 'pp'];
    for (const k of COINS) {
      const need = deltas[k] < 0 ? -deltas[k] : 0;
      if (!need) continue;
      if (c[k] >= need) { c[k] -= need; continue; }
      let owe = (need - c[k]) * CV[k];
      const others = asc.filter(x => x !== k).reduce((t, x) => t + c[x] * CV[x], 0);
      if (others < owe) return { error: 'Not enough coins: that costs ' + need + ' ' + k + ' and you have ' + fmtCoins(coins) + '.' };
      c[k] = 0;
      for (const x of asc) {
        if (x === k || owe <= 0 || !c[x]) continue;
        const n = Math.min(c[x], Math.ceil(owe / CV[x]));
        c[x] -= n; owe -= n * CV[x];
        notes.push(n + ' ' + x);
      }
      if (owe < 0) { changed = true; let ch = -owe; ['pp', 'gp', 'sp', 'cp'].forEach(x => { const n = Math.floor(ch / CV[x]); if (n) { c[x] += n; ch -= n * CV[x]; } }); }
    }
    return { coins: c, note: notes.length ? 'Paid partly with ' + notes.join(', ') + (changed ? ' (change given back).' : '.') : '' };
  }
  const fmtCoins = c => COINS.filter(k => c[k]).map(k => c[k] + ' ' + k).join(', ') || 'no coins';
  function setCoins(charId, coins) {
    const c = charById(charId);
    if (!c) return;
    const o = {};
    COINS.forEach(k => { if (coins[k]) o[k] = coins[k]; });
    if (Object.keys(o).length) c.coins = o; else delete c.coins;
    commit();
  }

  // ---------- weight ----------
  function weightOf(c) {
    let w = 0;
    list(c).forEach(e => { const d = def(e); if (d && d.weight) w += d.weight * (d.stack || !equippable(d) ? qtyOf(e) : 1); });
    const coins = coinsOf(c);
    w += COINS.reduce((t, k) => t + coins[k], 0) / 50;
    return Math.round(w * 10) / 10;
  }

  // ---------- the bag ----------
  const GROUPS = [['equipped', 'Equipped'], ['magic', 'Magic'], ['consumables', 'Potions & consumables'], ['gear', 'Gear'], ['treasure', 'Treasure']];
  function groupOf(e, d) {
    if (isEquipped(e, d)) return 'equipped';
    if (d.kind === 'treasure') return 'treasure';
    if (d.use) return 'consumables';
    if (!d.mundane) return 'magic';
    return 'gear';
  }
  function bagSummary(c) {
    const items = list(c);
    const pots = items.filter(e => (def(e) || {}).kind === 'potion').reduce((t, e) => t + qtyOf(e), 0);
    const magic = items.filter(e => { const d = def(e); return d && !d.mundane && d.kind !== 'potion' && d.kind !== 'scroll'; }).length;
    const coins = coinsOf(c);
    const bits = [];
    if (pots) bits.push(pots + ' potion' + (pots === 1 ? '' : 's'));
    if (magic) bits.push(magic + ' magic item' + (magic === 1 ? '' : 's'));
    if (!bits.length && items.length) bits.push(items.length + ' item' + (items.length === 1 ? '' : 's'));
    bits.push(COINS.some(k => coins[k]) ? COINS.filter(k => coins[k] && (k === 'gp' || k === 'pp' || k === 'sp')).map(k => coins[k] + ' ' + k).join(', ') || fmtCoins(coins) : '0 gp');
    return bits.join(' · ');
  }
  function openBag(charId) {
    const c0 = charById(charId);
    if (!c0) return;
    if (bagFor && bagFor.charId === charId && bagFor.dlg.ov.isConnected) { bagFor.dlg.focusFirst(); return; }
    const dlg = dialog((c0.name || 'Your') + '\'s bag', 'it-bag');
    const st = { q: '', msg: '', coinText: '' };
    bagFor = { charId, dlg };
    dlg.onClose = () => { if (bagFor && bagFor.dlg === dlg) bagFor = null; };
    const draw = () => {
      const c = charById(charId);
      if (!c) { dlg.close(); return; }
      const typing = document.activeElement && dlg.body.contains(document.activeElement) && document.activeElement.tagName === 'TEXTAREA';
      if (typing) return;   // don't wipe the notes box while someone types in it
      const coins = coinsOf(c), q = st.q.trim().toLowerCase();
      const rows = list(c).map(e => ({ e, d: def(e) })).filter(x => x.d && (!q || (label(x.e, x.d) + ' ' + (x.d.desc || '') + ' ' + (x.e.note || '')).toLowerCase().includes(q)));
      const mayEdit = fn('canWriteChar') ? canWriteChar(c) : true;
      let html = '<p class="it-bag-sum">' + h(bagSummary(c)) + ' · carrying ' + weightOf(c) + ' lb of ' + ((fn('abilityScore') ? abilityScore(c, 'str') : (c.stats || {}).str || 10) * 15) + '</p>';
      html += '<section class="it-coins" aria-label="Coins"><div class="it-coin-row">' + COINS.map(k => '<div class="it-coin"><button type="button" class="it-step" data-coin="' + k + '" data-d="-1" aria-label="One ' + k + ' less"' + (coins[k] ? '' : ' disabled') + '>−</button><span class="it-coin-v"><b>' + coins[k] + '</b> ' + k + '</span><button type="button" class="it-step" data-coin="' + k + '" data-d="1" aria-label="One ' + k + ' more">+</button></div>').join('') + '</div>' +
        '<form class="it-coin-form" data-form="coins"><input data-k="coinText" class="parchment-input" placeholder="Add or spend: -15gp, +3 sp" value="' + h(st.coinText) + '" aria-label="Add or spend coins"><button type="submit" class="btn-secondary btn-sm">Apply</button></form>' +
        (st.msg ? '<p class="it-coin-msg" role="status">' + h(st.msg) + '</p>' : '') + '</section>';
      html += '<div class="it-search"><input data-k="q" type="search" class="search-input" placeholder="Search your bag" value="' + h(st.q) + '" aria-label="Search your bag">' +
        '<button type="button" class="btn-secondary btn-sm" data-act="add">Add item</button>' + (isDM() ? '<button type="button" class="btn-secondary btn-sm" data-act="dmgive">Give an item (DM)</button>' : '') + '</div>';
      // weapons and armour from the Gear block that are not bag items
      const fromGear = [];
      const inBag = new Set(list(c).filter(e => isEquipped(e, def(e))).map(e => (weaponOf(baseOf(e, def(e))) || {}).id).filter(Boolean));
      (Array.isArray(c.weapons) ? c.weapons : Object.values(c.weapons || {})).map(weaponOf).filter(Boolean).forEach(w => { if (!inBag.has(w.id)) fromGear.push(w.name); });
      if (c.armor && c.armor !== 'none' && !list(c).some(e => isEquipped(e, def(e)) && eff(def(e)).armor)) fromGear.push(armorName(c.armor));
      if (c.shield && !list(c).some(e => isEquipped(e, def(e)) && eff(def(e)).shield)) fromGear.push('Shield');
      GROUPS.forEach(([g, title]) => {
        const rs_ = rows.filter(x => groupOf(x.e, x.d) === g);
        if (!rs_.length && !(g === 'equipped' && fromGear.length && !q)) return;
        html += '<section class="it-group"><h3 class="it-h">' + title + '</h3>';
        if (g === 'equipped' && fromGear.length && !q) html += '<p class="it-muted it-fromgear">From your Gear block: ' + h(fromGear.join(', ')) + '</p>';
        html += rs_.map(({ e, d }) => rowHTML(c, e, d, mayEdit)).join('') + '</section>';
      });
      if (!rows.length && !fromGear.length) html += '<p class="it-muted">' + (q ? 'Nothing in the bag matches.' : 'The bag is empty. Add items, or turn your notes below into items.') + '</p>';
      // DM: offers waiting
      const waiting = pendingFor(charId);
      if (waiting.length) html += '<p class="it-muted">Waiting for ' + h(c.name || 'them') + ' to accept: ' + waiting.map(o => h(o.name) + (N(o.qty) > 1 ? ' ×' + N(o.qty) : '') + (isDM() ? ' <button type="button" class="it-link" data-withdraw="' + h(o.id) + '">withdraw</button>' : '')).join(', ') + '</p>';
      html += '<section class="it-group"><h3 class="it-h">Other notes</h3><textarea data-k="notes" class="parchment-input it-notes" rows="4" aria-label="Other notes">' + h(c.inventory || '') + '</textarea>' +
        '<div class="it-notes-acts"><button type="button" class="btn-secondary btn-sm" data-act="savenotes">Save notes</button>' +
        (String(c.inventory || '').trim() && !c.inventoryConverted ? '<button type="button" class="btn-secondary btn-sm" data-act="convert">Turn these lines into bag items…</button>' : '') + '</div></section>';
      keepFocus(dlg.ov, () => {
        const sc = dlg.body.scrollTop;
        dlg.body.innerHTML = html;
        dlg.body.scrollTop = sc;
        dlg.foot.innerHTML = '<span class="it-muted">Changes save straight away.</span><span class="it-foot-r"><button type="button" class="btn-secondary" data-act="close">Close</button></span>';
      });
    };
    dlg.body.addEventListener('input', e => {
      const k = e.target.getAttribute('data-k');
      if (k === 'q') { st.q = e.target.value; draw(); }
      if (k === 'coinText') st.coinText = e.target.value;
    });
    dlg.body.addEventListener('submit', e => {
      e.preventDefault();
      const deltas = parseCoins(st.coinText);
      if (!deltas) { st.msg = 'Type an amount like -15gp or +3 sp.'; draw(); return; }
      const r = spendCoins(coinsOf(charById(charId)), deltas);
      if (r.error) { st.msg = r.error; draw(); return; }
      st.msg = Object.keys(deltas).map(k => (deltas[k] > 0 ? 'Added ' : 'Spent ') + Math.abs(deltas[k]) + ' ' + k).join(', ') + '. ' + r.note;
      st.coinText = '';
      setCoins(charId, r.coins);
    });
    dlg.body.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || !dlg.body.contains(b)) return;
      if (b.hasAttribute('data-coin')) {
        const k = b.getAttribute('data-coin'), dd = N(b.getAttribute('data-d')), cs = coinsOf(charById(charId));
        cs[k] = Math.max(0, cs[k] + dd); st.msg = ''; setCoins(charId, cs); return;
      }
      if (st.msg && b.type !== 'submit' && !b.hasAttribute('data-coin')) { st.msg = ''; draw(); }
      if (b.hasAttribute('data-withdraw')) { deleteOffer(b.getAttribute('data-withdraw')); draw(); return; }
      const act = b.getAttribute('data-act'), uid = b.getAttribute('data-uid');
      if (act === 'add') return openPicker(charId, 'add');
      if (act === 'dmgive') return openGivePicker(charId);
      if (act === 'savenotes') { const ta = dlg.body.querySelector('[data-k="notes"]'); const c = charById(charId); if (c && ta) { c.inventory = ta.value; ta.blur(); commit(); flash('Notes saved.'); } return; }
      if (act === 'convert') { const ta = dlg.body.querySelector('[data-k="notes"]'); const c = charById(charId); if (c && ta && ta.value !== c.inventory) { c.inventory = ta.value; commit(); } return convertNotes(charId); }
      if (act === 'use') return use(charId, uid);
      if (act === 'minus') return bump(charId, uid, -1);
      if (act === 'plus') return bump(charId, uid, 1);
      if (act === 'equip') return toggleEquip(charId, uid);
      if (act === 'attune') return toggleAttune(charId, uid);
      if (act === 'give') return giveToParty(charId, uid);
      if (act === 'remove') { const c = charById(charId), en = list(c).find(x => x.uid === uid); return removeItem(charId, uid, en && qtyOf(en) > 1 ? undefined : undefined); }
    });
    dlg.foot.addEventListener('click', e => { if (e.target.closest('[data-act="close"]')) dlg.close(); });
    dlg.redraw = draw; redrawers.add(draw);
    draw();
    dlg.focusFirst();
    return dlg;
  }
  function rowHTML(c, e, d, mayEdit) {
    const q = qtyOf(e), stackish = d.stack || !equippable(d), eq = isEquipped(e, d), rq = reqCheck(c, d);
    const ammo = d.use && d.use.ammo;
    const bits = [effectText(d, e), d.attune ? (e.attuned ? 'attuned' : 'needs attunement') : '', d.weight ? (Math.round(d.weight * (stackish ? q : 1) * 100) / 100) + ' lb' : ''].filter(Boolean);
    const acts = [];
    if (mayEdit) {
      if (d.use && !ammo) acts.push('<button type="button" class="it-btn is-use" data-act="use" data-uid="' + h(e.uid) + '"' + (q ? '' : ' disabled') + '>' + (d.kind === 'potion' ? 'Drink' : d.kind === 'scroll' ? 'Read' : 'Use') + '</button>');
      if (ammo) acts.push('<button type="button" class="it-step" data-act="minus" data-uid="' + h(e.uid) + '" aria-label="One fewer"' + (q ? '' : ' disabled') + '>−1</button><button type="button" class="it-step" data-act="plus" data-uid="' + h(e.uid) + '" aria-label="One more">+1</button>');
      if (equippable(d)) acts.push('<button type="button" class="it-btn' + (eq ? ' is-on' : '') + '" aria-pressed="' + eq + '" data-act="equip" data-uid="' + h(e.uid) + '">' + (eq ? 'Equipped' : 'Equip') + '</button>');
      if (d.attune) acts.push('<button type="button" class="it-btn' + (e.attuned ? ' is-on' : '') + '" aria-pressed="' + !!e.attuned + '" data-act="attune" data-uid="' + h(e.uid) + '"' + (!e.attuned && !rq.ok ? ' title="' + h(rq.why) + '"' : '') + '>' + (e.attuned ? 'Attuned' : 'Attune') + '</button>');
      acts.push('<button type="button" class="it-btn" data-act="give" data-uid="' + h(e.uid) + '">Give</button>');
      acts.push('<button type="button" class="it-btn is-x" data-act="remove" data-uid="' + h(e.uid) + '" aria-label="Drop ' + h(label(e, d)) + '">Drop</button>');
    }
    return '<div class="it-row' + (ammo && !q ? ' is-empty' : '') + '"><div class="it-row-main"><span class="it-row-n">' + h(label(e, d)) + (stackish && (q !== 1 || d.stack) ? ' <span class="it-qty">×' + q + '</span>' : '') + '</span>' +
      (bits.length ? '<span class="it-row-m">' + h(bits.join(' · ')) + '</span>' : '') +
      '<span class="it-row-d">' + h(d.desc || '') + (eff(d).note ? ' ' + h(eff(d).note) : '') + (e.note ? ' <i>' + h(e.note) + '</i>' : '') + '</span></div>' +
      '<div class="it-row-acts">' + acts.join('') + '</div></div>';
  }

  // ---------- turn the old free-text inventory into bag items ----------
  const WORDN = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twenty: 20 };
  function norm(s) {
    return String(s || '').toLowerCase().replace(/[’']s\b/g, '').replace(/[’']/g, '').replace(/armour/g, 'armor').replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9+]+/g, ' ').trim()
      .split(/\s+/).filter(w => w && !['of', 'the'].includes(w)).map(w => (w.length > 3 && /ies$/.test(w) ? w.slice(0, -3) + 'y' : w.length > 3 && /(ches|shes|xes|sses)$/.test(w) ? w.slice(0, -2) : w.length > 3 && /s$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w)).join(' ');
  }
  let index = null;
  function buildIndex() {
    index = new Map();
    CAT().forEach(d => {
      if (d.chooseSpell || (eff(d).weapon && eff(d).weapon.chooseBase) || (eff(d).armor && eff(d).armor.chooseBase)) return;
      const k = norm(d.name);
      if (!index.has(k)) index.set(k, d);
      const k2 = norm(d.name.replace(/\barmou?r\b/i, ''));
      if (k2 && !index.has(k2)) index.set(k2, d);
    });
    return index;
  }
  function matchName(s) {
    const idx = index || buildIndex(), k = norm(s);
    if (!k) return null;
    if (idx.has(k)) return idx.get(k);
    if (idx.has(k + ' armor')) return idx.get(k + ' armor');
    // ordinary gear only: match on the last word ("20 bolts" -> Crossbow bolts, "wooden shield" -> Shield)
    const last = k.split(' ').pop();
    const cands = CAT().filter(d => d.mundane && norm(d.name).split(' ').pop() === last);
    return cands.length === 1 ? cands[0] : null;
  }
  function parsePiece(p) {
    let s = p.trim().replace(/\s+each$/i, '').replace(/[.]+$/, '');
    if (!s) return null;
    const coins = parseCoins(s);
    if (coins && /^\s*[+\-−]?\s*\d+\s*(cp|sp|ep|gp|pp|gold|silver|copper|platinum|electrum)/i.test(s)) return { coins };
    let qty = 1, m;
    if ((m = s.match(/^(\d+)\s*[x×]?\s+(.+)$/i))) { qty = N(m[1]); s = m[2]; }
    else if ((m = s.match(/^(a|an|one|two|three|four|five|six|seven|eight|nine|ten|twenty)\s+(.+)$/i))) { qty = WORDN[m[1].toLowerCase()]; s = m[2]; }
    if ((m = s.match(/^(.+?)\s*(?:[x×]\s*(\d+)|\((\d+)\))$/i))) { qty = N(m[2] || m[3]); s = m[1]; }
    const d = matchName(s);
    return d ? { d, qty: Math.max(1, qty) } : null;
  }
  function parseInventory(text) {
    const found = [], coins = {}, rest = [];
    String(text || '').split(/\n/).forEach(line => {
      const keep = [];
      line.split(/[,;]/).forEach(piece => {
        if (!piece.trim()) return;
        const parts = piece.split(/\s+with\s+/i).map(parsePiece);
        if (parts.every(Boolean)) parts.forEach(r => { if (r.coins) Object.keys(r.coins).forEach(k => { coins[k] = (coins[k] || 0) + r.coins[k]; }); else found.push({ d: r.d, qty: r.qty, from: piece.trim() }); });
        else keep.push(piece.trim());
      });
      if (keep.length) rest.push(keep.join(', '));
    });
    return { found, coins, rest };
  }
  function convertNotes(charId) {
    const c = charById(charId);
    if (!c) return;
    const r = parseInventory(c.inventory);
    const dlg = dialog('Turn notes into bag items', 'it-propose');
    // ordinary weapons / armour only go on if the Gear block already has them, so no numbers change
    const equipNow = d => { const x = eff(d); if (x.weapon) return (c.weapons || []).some(v => (weaponOf(v) || {}).id === x.weapon.base); if (x.armor) return c.armor === x.armor.base; if (x.shield) return !!c.shield; return false; };
    const coinTxt = Object.keys(r.coins).filter(k => r.coins[k]).map(k => r.coins[k] + ' ' + k).join(', ');
    dlg.body.innerHTML = '<p class="it-desc">Here is what the app recognised. Nothing is saved until you confirm.</p>' +
      (r.found.length ? '<h3 class="it-h">Bag items</h3><table class="it-diff"><tbody>' + r.found.map(f => '<tr><th scope="row">' + h(f.from) + '</th><td aria-hidden="true">→</td><td class="it-to">' + h(f.d.name) + (f.qty > 1 ? ' ×' + f.qty : '') + (equippable(f.d) ? (equipNow(f.d) ? ' (equipped)' : ' (carried)') : '') + '</td></tr>').join('') + '</tbody></table>' : '<p class="it-muted">No items recognised.</p>') +
      (coinTxt ? '<h3 class="it-h">Coins</h3><p>Add ' + h(coinTxt) + ' to your purse.</p>' : '') +
      '<h3 class="it-h">Stays in Other notes</h3>' + (r.rest.length ? '<ul class="it-lines">' + r.rest.map(x => '<li>' + h(x) + '</li>').join('') + '</ul>' : '<p class="it-muted">Nothing: the notes will be empty.</p>');
    dlg.foot.innerHTML = '<span></span><span class="it-foot-r"><button type="button" class="btn-secondary" data-act="cancel">Cancel</button><button type="button" class="btn-primary" data-act="ok"' + (r.found.length || coinTxt ? '' : ' disabled') + '>Confirm</button></span>';
    dlg.foot.addEventListener('click', e => {
      const a = e.target.closest('[data-act]');
      if (!a) return;
      if (a.getAttribute('data-act') === 'cancel') return dlg.close();
      const cc = charById(charId);
      if (!cc) return dlg.close();
      r.found.forEach(f => {
        const entry = { uid: uidNew(), itemId: f.d.id, name: f.d.name, equipped: equippable(f.d) ? equipNow(f.d) : false };
        if (f.d.stack || !equippable(f.d)) entry.qty = f.qty;
        mutate(cc, { kind: 'add', entry });
        for (let i = 1; i < f.qty && equippable(f.d) && !f.d.stack; i++) mutate(cc, { kind: 'add', entry: Object.assign({}, entry, { uid: uidNew(), equipped: false }) });
      });
      const sp = spendCoins(coinsOf(cc), r.coins);
      if (!sp.error) { const o = {}; COINS.forEach(k => { if (sp.coins[k]) o[k] = sp.coins[k]; }); if (Object.keys(o).length) cc.coins = o; }
      cc.inventory = r.rest.join('\n');
      cc.inventoryConverted = true;
      commit();
      flash('Added ' + r.found.length + ' line' + (r.found.length === 1 ? '' : 's') + ' to the bag.');
      dlg.close();
    });
    dlg.focusFirst();
  }

  // ---------- sheet block: magic items with Equipped / Attuned toggles ----------
  function blockHTML(c) {
    if (!c) return '';
    const id = h(c.id), mayEdit = fn('canWriteChar') ? canWriteChar(c) : true;
    const magic = list(c).map(e => ({ e, d: def(e) })).filter(x => x.d && !x.d.mundane && !x.d.use);
    const waiting = pendingFor(c.id);
    return '<div class="it-block"><div class="it-block-h"><span class="it-block-t">Magic items</span><span class="it-muted">Attuned ' + attunedCount(c) + ' of ' + ATTUNE_MAX + ' · bag: ' + h(bagSummary(c)) + '</span></div>' +
      (magic.length ? magic.map(({ e, d }) => rowHTML(c, e, d, mayEdit).replace(/data-act="(use|give|remove|equip|attune|minus|plus)" data-uid="([^"]+)"/g, (m, act, uid) => 'onclick="Items._act(\'' + id + '\',\'' + act + '\',\'' + uid + '\')"')).join('')
        : '<p class="it-muted">No magic items yet. When you find one, add it here and the sheet works out the numbers.</p>') +
      (waiting.length ? '<p class="it-muted">Waiting to be accepted: ' + waiting.map(o => h(o.name)).join(', ') + '</p>' : '') +
      '<div class="it-block-acts"><button type="button" class="btn-secondary btn-sm" onclick="Items.openBag(\'' + id + '\')">Open bag</button>' +
      (mayEdit ? '<button type="button" class="btn-secondary btn-sm" onclick="Items.openPicker(\'' + id + '\')">Add item</button>' : '') +
      (isDM() ? '<button type="button" class="btn-secondary btn-sm" onclick="Items.openGivePicker(\'' + id + '\')">Give an item</button>' : '') + '</div></div>';
  }
  function _act(charId, act, uid) {
    if (act === 'use') return use(charId, uid);
    if (act === 'give') return giveToParty(charId, uid);
    if (act === 'remove') return removeItem(charId, uid);
    if (act === 'equip') return toggleEquip(charId, uid);
    if (act === 'attune') return toggleAttune(charId, uid);
    if (act === 'minus') return bump(charId, uid, -1);
    if (act === 'plus') return bump(charId, uid, 1);
  }

  // ---------- styles ----------
  function css() {
    if (document.getElementById('items-css')) return;
    const s = document.createElement('style');
    s.id = 'items-css';
    s.textContent = `
.it-overlay{padding:1rem}
.it-modal{width:min(640px,96vw);font-family:var(--f-body);font-size:var(--fs-md);color:var(--c-text)}
.it-modal.it-bag{width:min(860px,96vw);height:calc(100vh - 2rem)}
.it-modal.it-picker{width:min(720px,96vw);height:calc(100vh - 2rem)}
.it-modal .modal-header{display:flex;align-items:center;justify-content:space-between;gap:1rem}
.it-modal .modal-footer{display:flex;align-items:center;justify-content:space-between;gap:.6rem}
.it-foot-r{display:flex;gap:.6rem;align-items:center;margin-left:auto}
.it-modal .btn-primary{width:auto;padding:.5rem 1.4rem}
.it-lead{font-size:var(--fs-lg);margin:0 0 .5rem}
.it-desc{margin:0 0 .8rem;line-height:1.45}
.it-note,.it-muted{color:var(--c-muted);font-size:var(--fs-sm)}
.it-muted{margin:.3rem 0}
.it-h{font-size:var(--fs-sm);font-weight:600;font-variant-caps:small-caps;letter-spacing:.07em;color:var(--c-bronze-hi);margin:1rem 0 .4rem;text-transform:none}
.it-controls{display:flex;flex-wrap:wrap;gap:.7rem 1rem;align-items:flex-end;margin:.3rem 0 .6rem}
.it-field{display:flex;flex-direction:column;gap:.25rem;flex:1 1 14rem;font-size:var(--fs-sm);color:var(--c-muted)}
.it-field.it-narrow{flex:0 1 9rem;max-width:22rem}
.it-field.it-narrow .parchment-input{max-width:10rem}
.it-field .parchment-input{padding:.4rem .6rem;font-size:var(--fs-md);width:100%;box-sizing:border-box}
.it-check{display:flex;align-items:center;gap:.4rem;font-size:var(--fs-sm);cursor:pointer;padding-bottom:.45rem}
.it-check small{color:var(--c-muted);font-size:var(--fs-xs)}
.it-check input{accent-color:var(--c-bronze-hi);width:16px;height:16px}
.it-diff{border-collapse:collapse;width:100%;font-variant-numeric:lining-nums tabular-nums}
.it-diff th{text-align:left;font-weight:500;padding:.3rem .8rem .3rem 0;border-bottom:1px solid var(--c-line)}
.it-diff td{padding:.3rem .5rem;border-bottom:1px solid var(--c-line);color:var(--c-muted)}
.it-diff td.it-from{text-decoration:line-through;text-decoration-color:var(--c-faint)}
.it-diff td.it-to{color:var(--c-text);font-weight:600}
.it-lines{margin:.5rem 0;padding-left:1.2rem;font-size:var(--fs-sm);color:var(--c-muted)}
.it-warn{margin:.7rem 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:.35rem}
.it-warn li{font-size:var(--fs-sm);padding:.4rem .7rem;border-radius:var(--r-sm);border:1px dashed color-mix(in srgb,var(--c-bloodied) 70%,transparent);color:var(--c-text)}
.it-warn li.is-block{border:1px solid var(--c-bad);color:var(--c-text)}
.it-warn-p{color:var(--c-bad)}
.it-cost{font-size:var(--fs-sm);padding:.4rem .7rem;border-radius:var(--r-sm);box-shadow:inset 0 0 0 1px var(--c-line-2)}
.it-scroll{padding:.2rem 0 .4rem}
.it-scroll p{margin:.3rem 0;line-height:1.45}
.it-search{display:flex;gap:.6rem;align-items:center;margin:.2rem 0 .6rem;flex-wrap:wrap}
.it-search .search-input{flex:1 1 16rem;min-width:0}
.it-search select.parchment-input{flex:0 0 auto;padding:.4rem .6rem;font-size:var(--fs-sm)}
.it-pick-row{display:grid;grid-template-columns:1fr auto;gap:.1rem 1rem;width:100%;text-align:left;background:none;border:0;border-bottom:1px solid var(--c-line);border-radius:var(--r-sm);padding:.5rem .6rem;color:var(--c-text);font:inherit;cursor:pointer}
.it-pick-row:hover{background:var(--c-surface-2)}
.it-pick-row:focus-visible,.it-btn:focus-visible,.it-step:focus-visible,.it-link:focus-visible{outline:2px solid var(--c-bronze-hi);outline-offset:2px}
.it-pick-n{font-weight:600}
.it-pick-m{font-size:var(--fs-xs);color:var(--c-bronze-hi);text-align:right}
.it-pick-d{grid-column:1/-1;font-size:var(--fs-sm);color:var(--c-muted)}
.it-bag-sum{margin:0 0 .6rem;color:var(--c-muted);font-size:var(--fs-sm)}
.it-coins{display:flex;flex-wrap:wrap;gap:.5rem .9rem;align-items:center;padding:.6rem .8rem;border-radius:var(--r-md);background:var(--c-surface-2)}
.it-coin{display:flex;align-items:center;gap:.3rem;font-variant-numeric:lining-nums tabular-nums}
.it-coin-v{min-width:3.3rem;text-align:center;white-space:nowrap}
.it-coin-row{display:grid;grid-template-columns:repeat(5,auto);justify-content:start;gap:.4rem .9rem;flex:1 0 100%}
.it-coin-form{display:flex;gap:.4rem;align-items:center}
.it-coin-form .parchment-input{width:13rem;padding:.35rem .6rem;font-size:var(--fs-sm)}
.it-coin-msg{flex:1 0 100%;margin:0;font-size:var(--fs-sm);color:var(--c-muted)}
.it-step{width:28px;height:28px;border-radius:50%;border:0;background:color-mix(in srgb,var(--c-text) 6%,transparent);box-shadow:inset 0 0 0 1px var(--c-line-2);color:var(--c-text);font:inherit;font-size:var(--fs-sm);cursor:pointer;padding:0}
.it-step:hover:not([disabled]){box-shadow:inset 0 0 0 1px var(--c-bronze-hi)}
.it-step[disabled]{opacity:.4;cursor:default}
.it-row-acts .it-step{width:auto;min-width:38px;border-radius:var(--r-pill);padding:0 .55rem}
.it-group{margin-top:.4rem}
.it-row{display:flex;gap:.8rem;align-items:flex-start;justify-content:space-between;padding:.5rem 0;border-bottom:1px solid var(--c-line)}
.it-row.is-empty .it-row-n{text-decoration:line-through;color:var(--c-muted)}
.it-row-main{display:flex;flex-direction:column;min-width:0;flex:1}
.it-row-n{font-weight:600}
.it-qty{font-weight:500;color:var(--c-bronze-hi);font-variant-numeric:lining-nums tabular-nums}
.it-row-m{font-size:var(--fs-xs);color:var(--c-bronze-hi)}
.it-row-d{font-size:var(--fs-sm);color:var(--c-muted);line-height:1.35}
.it-row-acts{display:flex;flex-wrap:wrap;gap:.3rem;justify-content:flex-end;flex:0 0 auto;max-width:50%}
.it-btn{font:inherit;font-size:var(--fs-xs);padding:.2rem .7rem;border-radius:var(--r-pill);border:1px dashed var(--c-line-2);background:none;color:var(--c-text);cursor:pointer}
.it-btn:hover{border-color:var(--c-bronze-hi)}
.it-btn.is-on{border-style:solid;border-color:var(--c-bronze-hi);background:color-mix(in srgb,var(--c-bronze) 20%,transparent)}
.it-btn.is-use{border-style:solid;border-color:var(--c-bonus);color:var(--c-text)}
.it-btn.is-x:hover{border-color:var(--c-bad);color:var(--c-bad)}
.it-btn[disabled]{opacity:.45;cursor:default}
.it-link{font:inherit;font-size:var(--fs-xs);background:none;border:0;color:var(--c-bronze-hi);text-decoration:underline;cursor:pointer;padding:0}
.it-notes{width:100%;box-sizing:border-box;font-size:var(--fs-md);padding:.5rem .7rem;resize:vertical;min-height:5rem}
.it-notes-acts{display:flex;gap:.5rem;margin-top:.4rem;flex-wrap:wrap}
.it-fromgear{margin-top:0}
.it-block{background:var(--parchment-dark);border-radius:var(--r-md);padding:1rem;font-family:var(--f-body)}
.it-block-h{display:flex;justify-content:space-between;align-items:baseline;gap:.6rem;flex-wrap:wrap;margin-bottom:.3rem}
.it-block-t{font-size:var(--fs-sm);font-variant-caps:small-caps;letter-spacing:.08em;color:var(--c-muted)}
.it-block .it-row{flex-wrap:wrap}
.it-block .it-row-main{flex:1 1 14rem}
.it-block .it-row-acts{max-width:none}
.it-block-acts{display:flex;gap:.5rem;flex-wrap:wrap;margin-top:.6rem}
.it-toast{position:fixed;left:50%;bottom:220px;transform:translateX(-50%);z-index:4100;display:flex;align-items:center;gap:12px;max-width:min(680px,92vw);padding:.55rem .7rem .55rem 1.2rem;border-radius:var(--r-pill);background:var(--c-surface-3);box-shadow:inset 0 0 0 1px var(--c-bronze),0 10px 30px rgba(0,0,0,.6);color:var(--c-text);font-family:var(--f-body);font-size:var(--fs-md)}
.it-toast[hidden]{display:none}
.it-toast small{color:var(--c-muted);font-size:var(--fs-xs)}
.it-toast .btn-primary{width:auto}
`;
    document.head.appendChild(s);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', css); else css();

  // live updates
  document.addEventListener('DOMContentLoaded', () => {
    if (!window.Session) return;
    Session.on('launch', startOffers);
    Session.on('me', renderToast);
    let t = null;
    Session.on('chars', () => { clearTimeout(t); t = setTimeout(() => { renderToast(); redrawOpen(); }, 60); });
  });

  window.Items = {
    // engine
    list, def, active, effects: sum, mutate, snapshot, ATTUNE_MAX,
    // hooks
    score, scoreNote, acParts, saveBonus, spellBonus, walkSpeed, fly, weaponView, weaponExtra, weaponChips, ammoFor, cards,
    // UI
    add, remove: removeItem, toggleEquip, toggleAttune, bump, use, openPicker, openBag, bagSummary, blockHTML, _act,
    give, openGivePicker, reviewOffer, giveToParty,
    // coins and notes
    parseCoins, spendCoins, coinsOf, parseInventory, convertNotes,
  };
})();
