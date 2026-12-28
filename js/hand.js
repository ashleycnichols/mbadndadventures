// ============================================================
// HAND: the player's combat action cards (see docs/rework/CONTRACT.md)
//   Hand.build(char)                -> cards from the character's real data
//   Hand.render(el, {char, isTurn, used, onMarkUsed(cost), onPlaceArea(card), onUndo?(cost)})
//   Hand.economyHTML(char, used, isTurn)   left block: Action / Bonus / Reaction / Movement
//   Hand.statsHTML(char)                   right block: class, AC, DC, slot gems, resources
// Players roll physical dice: cards say what to roll and what to add.
// Area sizes follow the 5e wording: circle sizeFt = radius, cone/line = length, cube = side.
// ============================================================
(function () {
  // ---------- safe access to the app's globals ----------
  const has = name => typeof window[name] === 'function';
  const call = (name, ...a) => (has(name) ? window[name](...a) : undefined);
  // const globals from js/data.js are not window properties, so look them up by name
  const LIST = name => {
    switch (name) {
      case 'CLASSES': return typeof CLASSES !== 'undefined' ? CLASSES : [];
      case 'RACES': return typeof RACES !== 'undefined' ? RACES : [];
      case 'SPELLS': return typeof SPELLS !== 'undefined' ? SPELLS : [];
      case 'WEAPONS': return typeof WEAPONS !== 'undefined' ? WEAPONS : [];
    }
    return [];
  };
  const h = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const ord = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  const fmt = n => (n >= 0 ? '+' : '−') + Math.abs(n);
  const dmgStr = (dice, mod) => dice + (mod ? (mod > 0 ? '+' : '−') + Math.abs(mod) : '');
  const slug = s => String(s || '').trim().toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const ABN = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };

  function resolve(list, v) {
    if (!v) return null;
    const s = String(v).trim().toLowerCase(), g = slug(v), gg = g.replace(/-/g, '');
    return list.find(x => x.id === s || x.id === g || x.id === gg || String(x.name || '').toLowerCase() === s) || null;
  }

  // A copy of the character with ids resolved (some data stores names like "Sorcerer" / "Fire Bolt")
  function norm(c) {
    const cls = resolve(LIST('CLASSES'), c.class), race = resolve(LIST('RACES'), c.race);
    const arr = v => (Array.isArray(v) ? v : v ? Object.values(v) : []);
    const spells = arr(c.spells).map(x => (resolve(LIST('SPELLS'), x) || {}).id || x);
    const weapons = arr(c.weapons).map(x => (resolve(LIST('WEAPONS'), x) || {}).id || x);
    return Object.assign({}, c, {
      class: cls ? cls.id : c.class, race: race ? race.id : c.race, level: +c.level || 1, spells, weapons,
      stats: c.stats || { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
      usedSlots: c.usedSlots || {}, resUsed: c.resUsed || {}, conditions: arr(c.conditions), skillProfs: arr(c.skillProfs), expertise: arr(c.expertise),
    });
  }
  const mod = (c, ab) => (has('abilityMod') ? abilityMod(c, ab) : Math.floor(((c.stats?.[ab] || 10) - 10) / 2));
  const pbOf = c => (has('proficiencyBonus') ? proficiencyBonus(c) : Math.ceil((c.level || 1) / 4) + 1);
  const classOf = c => LIST('CLASSES').find(x => x.id === c.class) || null;
  const casterOf = c => (has('casterClass') ? casterClass(c) : classOf(c));
  const slotsOf = c => (has('slotsFor') ? slotsFor(c) : (casterOf(c)?.spellSlots?.[Math.min((c.level || 1) - 1, 19)] || []));
  const acOf = c => (has('calcAC') ? calcAC(c) : 10 + mod(c, 'dex'));
  const resources = c => (has('classResources') ? classResources(c) : []);
  const resLeftOf = (c, r) => Math.max(0, r.max - Math.min(r.max, (c.resUsed || {})[r.id] || 0));
  const features = c => { try { return has('featureList') ? featureList(c) : []; } catch (e) { return []; } };
  const speedOf0 = c => (has('raceSpeed') ? raceSpeed(c) : (LIST('RACES').find(r => r.id === c.race)?.speed || 30)) + (has('classSpeedBonus') ? classSpeedBonus(c) : 0);
  const speedOf = c => (window.Items ? Items.walkSpeed(c, speedOf0(c)) : speedOf0(c));   // magic boots
  const skill = (c, name) => { try { return has('skillBonus') ? skillBonus(c, name) : null; } catch (e) { return null; } };
  function spellInfo(c) {
    const cc = casterOf(c);
    if (!cc || !cc.spellcaster) return null;
    const m = cc.statHp ? mod(c, cc.statHp) : 0, pb = pbOf(c);
    const ib = k => (window.Items ? Items.spellBonus(c, k) : 0);   // Wand of the War Mage, Rod of the Pact Keeper...
    return { mod: m, atk: pb + m + ib('attack'), dc: 8 + pb + m + ib('dc'), stat: cc.statHp };
  }
  // Slot level a spell of level L would use now (lowest free slot of L or above), like castSpell in sheet.js
  function slotFor(c, L) {
    const s = slotsOf(c);
    for (let i = L; i <= s.length; i++) { const t = s[i - 1] || 0, left = t - ((c.usedSlots || {})[i] || 0); if (t > 0 && left > 0) return { level: i, left, total: t }; }
    return null;
  }
  function slotsLine(c, L) {
    const use = slotFor(c, L);
    if (!use) return 'No slots left';
    return use.left + ' of ' + use.total + ' slots' + (use.level > L ? ' (' + ord(use.level) + ')' : '');
  }

  // ---------- icons: small original line glyphs (viewBox 48) ----------
  const ICONS = {
    flame: '<path d="M24 6c6 9 12 13 12 22a12 12 0 0 1-24 0c0-6 4-9 6-13 2 4 4 5 6 5-2-5-1-9 0-14z"/><path d="M24 40a5 5 0 0 1-5-5c0-3 3-5 5-8 2 3 5 5 5 8a5 5 0 0 1-5 5z"/>',
    darts: '<path d="M8 34l14-8M10 22l16-6M14 12l18-2"/><circle cx="24" cy="26" r="2"/><circle cx="28" cy="16" r="2"/><circle cx="34" cy="10" r="2"/>',
    cone: '<path d="M8 24l30-14v28z"/><path d="M8 24h6"/>',
    burst: '<circle cx="24" cy="24" r="8"/><path d="M24 6v6M24 36v6M6 24h6M36 24h6M11 11l4 4M33 33l4 4M37 11l-4 4M15 33l-4 4"/>',
    cube: '<path d="M24 8l14 7v16l-14 7-14-7V15z"/><path d="M10 15l14 7 14-7M24 22v16"/>',
    line: '<path d="M6 30l30-14"/><path d="M8 36l30-14"/><path d="M36 14l6 4-4 6"/>',
    bolt: '<path d="M28 4L12 27h11l-4 17 17-24H25z"/>',
    frost: '<path d="M24 6v36M8 15l32 18M40 15L8 33"/><path d="M20 9l4 4 4-4M20 39l4-4 4 4"/>',
    skull: '<path d="M12 22a12 12 0 0 1 24 0v6l-4 3v6H16v-6l-4-3z"/><circle cx="19" cy="24" r="3"/><circle cx="29" cy="24" r="3"/><path d="M22 37v-4M26 37v-4"/>',
    sun: '<circle cx="24" cy="24" r="7"/><path d="M24 5v7M24 36v7M5 24h7M36 24h7M10.5 10.5l5 5M32.5 32.5l5 5M37.5 10.5l-5 5M15.5 32.5l-5 5"/>',
    drop: '<path d="M24 6c7 10 12 16 12 23a12 12 0 0 1-24 0c0-7 5-13 12-23z"/><path d="M19 30a5 5 0 0 0 5 5"/>',
    wave: '<path d="M6 18c4-4 8 4 12 0s8 4 12 0 8 4 12 0M6 26c4-4 8 4 12 0s8 4 12 0 8 4 12 0M6 34c4-4 8 4 12 0s8 4 12 0 8 4 12 0"/>',
    eye: '<path d="M4 24c6-9 13-13 20-13s14 4 20 13c-6 9-13 13-20 13S10 33 4 24z"/><circle cx="24" cy="24" r="6"/>',
    heart: '<path d="M24 40C10 30 6 23 6 17a8 8 0 0 1 18-4 8 8 0 0 1 18 4c0 6-4 13-18 23z"/><path d="M24 19v10M19 24h10"/>',
    shield: '<path d="M24 6l14 5v12c0 9-6 15-14 19-8-4-14-10-14-19V11z"/>',
    blade: '<path d="M12 36L34 14l4-4-1 6-21 22zM14 30l4 4M10 38l3-3"/>',
    axe: '<path d="M14 40L34 12"/><path d="M28 10c6-2 11 2 12 9-5 0-9-1-12-5z"/>',
    hammer: '<path d="M16 40l14-20"/><path d="M24 12l12 8 4-6-12-8z"/>',
    staff: '<path d="M14 42L34 8"/><circle cx="35" cy="7" r="3"/><path d="M20 30l4 2"/>',
    bow: '<path d="M14 6c14 6 14 30 0 36"/><path d="M14 6v36"/><path d="M10 24h28M34 20l4 4-4 4"/>',
    spear: '<path d="M10 38L36 12"/><path d="M32 8l8 0 0 8-4 0z"/>',
    fist: '<path d="M14 22v-6a3 3 0 0 1 6 0v4-6a3 3 0 0 1 6 0v6-5a3 3 0 0 1 6 0v6-3a3 3 0 0 1 6 0v10c0 8-5 13-13 13h-2c-6 0-10-4-11-10l-3-7a3 3 0 0 1 5-3z"/>',
    hourglass: '<path d="M14 8h20M14 40h20M16 8c0 10 16 10 16 16S16 30 16 40M32 8c0 10-16 10-16 16"/>',
    wind: '<path d="M6 18h24a5 5 0 1 0-5-5M6 26h32a5 5 0 1 1-5 5M6 34h16"/>',
    sparkle: '<path d="M24 6l3 15 15 3-15 3-3 15-3-15-15-3 15-3z"/>',
    note: '<path d="M18 36V12l18-4v22"/><circle cx="13" cy="36" r="5"/><circle cx="31" cy="30" r="5"/>',
    horns: '<path d="M10 10c0 10 6 14 14 14s14-4 14-14"/><path d="M14 28c2 8 6 12 10 12s8-4 10-12"/><circle cx="19" cy="30" r="1.5"/><circle cx="29" cy="30" r="1.5"/>',
    hand: '<path d="M16 26V12a3 3 0 0 1 6 0v10V9a3 3 0 0 1 6 0v13V11a3 3 0 0 1 6 0v17c0 8-5 13-12 13-5 0-8-3-11-8l-4-7a3 3 0 0 1 5-3z"/>',
    boot: '<path d="M16 6h10v18l12 6v8H12V26z"/><path d="M12 32h26"/>',
    swirl: '<path d="M24 24a4 4 0 1 1 4 4 8 8 0 1 1-8-8 12 12 0 1 1 12 12 16 16 0 0 1-16-16"/>',
    paw: '<circle cx="14" cy="20" r="3"/><circle cx="20" cy="13" r="3"/><circle cx="28" cy="13" r="3"/><circle cx="34" cy="20" r="3"/><path d="M24 22c6 0 10 8 10 12s-4 6-10 4c-6 2-10 0-10-4s4-12 10-12z"/>',
    x: '<path d="M14 14l20 20M34 14L14 34"/>',
    more: '<circle cx="14" cy="24" r="3"/><circle cx="24" cy="24" r="3"/><circle cx="34" cy="24" r="3"/>',
  };
  const svg = name => '<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">' + (ICONS[name] || ICONS.sparkle) + '</svg>';
  const TYPE_ICON = { fire: 'flame', force: 'darts', lightning: 'bolt', cold: 'frost', necrotic: 'skull', radiant: 'sun', poison: 'drop', acid: 'drop', thunder: 'wave', psychic: 'eye', piercing: 'spear', slashing: 'blade', bludgeoning: 'hammer' };
  function weaponIcon(w) {
    if (/bow|crossbow|sling|blowgun|dart/.test(w.id)) return 'bow';
    if (/axe|halberd|glaive/.test(w.id)) return 'axe';
    if (/club|mace|hammer|maul|flail|morningstar|pick/.test(w.id)) return 'hammer';
    if (/staff/.test(w.id)) return 'staff';
    if (/spear|javelin|pike|lance|trident/.test(w.id)) return 'spear';
    return 'blade';
  }

  // Plain help for each cost, shown in the card popover and the economy block
  const HELP = {
    action: 'An action is your main thing this turn. You get one.',
    bonus: 'A bonus action is a quick extra, only if something gives you one. You get one.',
    reaction: 'A reaction happens when something triggers it, even on someone else\'s turn. You get one per round.',
    free: 'This costs no action. It happens as part of something else you do.',
  };
  const COST_LABEL = { action: 'Action', bonus: 'Bonus', reaction: 'Reaction', free: 'No cost' };
  const COST_ORDER = { action: 0, bonus: 1, free: 2, reaction: 3 };

  // ---------- weapons ----------
  const W_EXTRA = {
    club: { light: 1 }, dagger: { light: 1, thrown: [20, 60] }, handaxe: { light: 1, thrown: [20, 60] }, javelin: { thrown: [30, 120] },
    'light-hammer': { light: 1, thrown: [20, 60] }, sickle: { light: 1 }, spear: { thrown: [20, 60], vers: '1d8' }, quarterstaff: { vers: '1d8' },
    greatclub: { two: 1 }, 'light-crossbow': { range: [80, 320], two: 1 }, dart: { range: [20, 60] }, shortbow: { range: [80, 320], two: 1 },
    sling: { range: [30, 120] }, battleaxe: { vers: '1d10' }, longsword: { vers: '1d10' }, warhammer: { vers: '1d10' }, trident: { thrown: [20, 60], vers: '1d8' },
    scimitar: { light: 1 }, shortsword: { light: 1 }, greataxe: { two: 1 }, greatsword: { two: 1 }, maul: { two: 1 },
    glaive: { reach: 1, two: 1 }, halberd: { reach: 1, two: 1 }, pike: { reach: 1, two: 1 }, lance: { reach: 1 }, whip: { reach: 1 },
    blowgun: { range: [25, 100] }, 'hand-crossbow': { range: [30, 120], light: 1 }, 'heavy-crossbow': { range: [100, 400], two: 1 }, longbow: { range: [150, 600], two: 1 },
  };
  function attackOf(c, w) {
    if (has('weaponAttack')) { try { return weaponAttack(c, w); } catch (e) { /* fall through */ } }
    const str = mod(c, 'str'), dex = mod(c, 'dex');
    const m = w.finesse ? Math.max(str, dex) : w.range === 'Ranged' ? dex : str;
    const magic = +((c.weaponBonus || {})[w.id]) || 0, archery = w.range === 'Ranged' && styleOn(c, 'archery') ? 2 : 0;
    return { atk: m + pbOf(c) + magic + archery, dmg: dmgStr(w.dmg, m + magic), proficient: true, crit: 20, dice: w.dmg, mod: m, magic, archery };
  }
  // Fighting styles the character picked (characters.js helper, or the raw field)
  const styleOn = (c, id) => (has('hasFightingStyle') ? hasFightingStyle(c, id) : (Array.isArray(c.fightingStyles) ? c.fightingStyles : Object.values(c.fightingStyles || {})).includes(id));
  // Damage split into dice / ability mod / magic, so chips can add to it
  function dmgParts(a) {
    if (a.dice != null && Number.isFinite(a.mod)) return { dice: String(a.dice), mod: a.mod, magic: a.magic || 0, flat: a.mod + (a.magic || 0) };
    const m = String(a.dmg).match(/^(\d*d\d+|\d+)\s*(?:([+−-])\s*(\d+))?/) || [];
    const flat = m[3] ? (m[2] === '+' ? 1 : -1) * +m[3] : 0;
    return { dice: m[1] || String(a.dmg), mod: flat, magic: 0, flat };
  }
  const attackCount = c => {
    const L = c.level || 1;
    if (c.class === 'fighter') return L >= 20 ? 4 : L >= 11 ? 3 : L >= 5 ? 2 : 1;
    if (has('hasInvocation') && hasInvocation(c, 'thirsting-blade')) return 2;   // with the pact weapon
    return features(c).some(f => f.name === 'Extra Attack') ? 2 : 1;
  };
  const sneakDice = c => (c.class === 'rogue' ? Math.ceil((c.level || 1) / 2) + 'd6' : null);
  const rageBonus = c => (c.class === 'barbarian' ? (c.level >= 16 ? 4 : c.level >= 9 ? 3 : 2) : 0);

  // Situational boosts the player taps on a card ("chips"): only the ones that can apply to this attack
  function attackChips(c, w, ranged, x, offhand) {
    const out = [], rb = rageBonus(c), sd = sneakDice(c);
    if (!ranged && !offhand && !x.two && styleOn(c, 'dueling')) out.push({ id: 'dueling', label: 'Dueling +2 damage', small: 'only weapon in hand' });
    if (!ranged && rb) out.push({ id: 'rage', label: 'Raging +' + rb + ' damage' });
    if (!ranged && c.class === 'barbarian' && (c.level || 1) >= 2) out.push({ id: 'reckless', label: 'Reckless Attack', small: 'advantage' });
    if (sd && (w.finesse || ranged)) out.push({ id: 'sneak', label: 'Sneak Attack +' + sd, small: 'once a turn' });
    return out;
  }
  const d20Line = on => (on.has('reckless') ? 'Roll <b>two d20s</b>, keep the higher, and add' : 'Roll a d20 and add');
  const extraDice = (on, c) => (on.has('sneak') ? ' + ' + sneakDice(c) : '');
  const chipFlat = (on, c, twoHands) => (on.has('dueling') && !twoHands ? 2 : 0) + (on.has('rage') ? rageBonus(c) : 0);

  function weaponCard(c, w, i) {
    if (window.Items) w = Items.weaponView(c, w);   // magic items may change it (Sun Blade: finesse, radiant)
    const a = attackOf(c, w), x = W_EXTRA[w.id] || {};
    const ranged = w.range === 'Ranged', thrown = !!x.thrown;
    const type = String(w.type || '').toLowerCase();
    const P = dmgParts(a);
    const n = attackCount(c);
    const reach = x.reach ? 10 : 5;
    const gwf = !ranged && (x.two || x.vers) && styleOn(c, 'great-weapon');
    const foot = ranged ? (x.range ? x.range[0] + '/' + x.range[1] + ' ft' : 'Ranged')
      : 'Melee · ' + reach + ' ft' + (thrown ? ' · thrown ' + x.thrown[0] + '/' + x.thrown[1] : '') + (w.finesse ? ' · finesse' : '');
    const chips = attackChips(c, w, ranged, x, false);
    // magic items: extra damage on every hit (Frost Brand), chips for the situational kind (Flame Tongue lit), ammo left
    const ichips = window.Items ? Items.weaponChips(c, w) : [], ammo = window.Items ? Items.ammoFor(c, w) : null;
    ichips.forEach(k => chips.push(k));
    const itemDmg = on => (a.extra ? ' + ' + a.extra : '') + ichips.filter(k => on.has(k.id)).map(k => ' + ' + k.dmg).join('');
    const make = on => {
      const dmg = dmgStr(P.dice, P.flat + chipFlat(on, c, false)) + extraDice(on, c) + itemDmg(on);
      let add = d20Line(on) + ' <b>' + fmt(a.atk) + '</b>. If you hit, roll <b>' + h(dmg) + '</b> ' + h(type) + '.';
      if (x.vers) add += ' Using two hands: <b>' + h(dmgStr(x.vers, P.flat + chipFlat(on, c, true)) + extraDice(on, c) + itemDmg(on)) + '</b>' + (on.has('dueling') ? ' (Dueling doesn\'t count with two hands)' : '') + '.';
      if (ranged && x.range) add += ' Past ' + x.range[0] + ' ft you roll with disadvantage.';
      if (thrown) add += ' You can throw it ' + x.thrown[0] + ' ft (up to ' + x.thrown[1] + ' ft with disadvantage).';
      if (n > 1) add += ' You attack <b>' + n + ' times</b> when you take the Attack action.';
      if (a.crit < 20) add += ' You score a critical hit on a ' + a.crit + ' or higher.';
      if (!a.proficient) add += ' You are not proficient, so no proficiency bonus is included.';
      if (gwf) add += ' <span class="card-note">Great Weapon Fighting' + (x.two ? '' : ' (two hands only)') + ': reroll any 1 or 2 on the damage dice once, and keep the new roll.</span>';
      const inc = [];
      if (P.magic) inc.push(fmt(P.magic) + ' weapon (to hit and damage)');
      if (a.archery) inc.push('Archery +2 to hit');
      if (a.extra) inc.push(a.extra + ' from ' + (a.extraFrom || 'a magic item'));
      if (inc.length) add += ' <span class="card-note">Already included: ' + inc.join(', ') + '.</span>';
      return { add, roll: fmt(a.atk) + (on.has('reckless') ? ' adv' : '') + ' · ' + dmg };
    };
    const base = make(new Set());
    const what = ranged ? 'Shoot at a creature you can see. Shooting with an enemy right next to you gives disadvantage.'
      : x.reach ? 'A long weapon: you can hit creatures up to 10 ft away.' : w.finesse ? 'A light, quick weapon. You can use Strength or Dexterity, whichever is better.' : 'Swing at a creature next to you.';
    return { id: 'w-' + w.id, kind: 'weapon', cost: 'action', costLabel: 'Action', name: w.name, roll: base.roll, foot: foot + (ammo ? ' · ' + ammo.name + ' ' + ammo.qty : ''), add: base.add, what,
      chips: chips.length ? chips : undefined, withChips: chips.length ? make : undefined,
      icon: svg(weaponIcon(w)), iconTone: 'weapon', pri: i === 0 ? 1 : i === 1 ? 3 : 5, _atk: a, _w: w };
  }

  // ---------- spells ----------
  const DT = 'acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder';
  const RE_DMG = new RegExp('(\\d+)d(\\d+)\\s*(\\+\\s*(\\d+|(?:your )?spellcasting (?:ability )?modifier))?\\s*(?:of the chosen\\s+)?(?:(' + DT + ')\\s+)?damage', 'i');
  const RE_HEAL = /regains?\s+(\d+d\d+)\s*(\+\s*your spellcasting ability modifier)?/i;
  const RE_SAVE = /\b(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma|STR|DEX|CON|INT|WIS|CHA)\s+sav/i;
  const WORDNUM = { two: 2, three: 3, four: 4, five: 5 };

  function areaOf(sp) {
    const t = (sp.range || '') + ' ' + (sp.detail || '') + ' ' + (sp.desc || '');
    const F = '(\\d+)[- ](?:foot|feet|ft)[- ]';
    let m;
    if ((m = t.match(new RegExp(F + 'cone', 'i')))) return { shape: 'cone', sizeFt: +m[1], label: m[1] + ' ft cone' };
    if ((m = t.match(new RegExp(F + '(?:cube|square)', 'i')))) return { shape: 'cube', sizeFt: +m[1], label: m[1] + ' ft cube' };
    if ((m = t.match(new RegExp(F + 'line', 'i'))) || (/line/i.test(t) && (m = t.match(new RegExp(F + 'long', 'i'))))) return { shape: 'line', sizeFt: +m[1], label: m[1] + ' ft line' };
    if ((m = t.match(new RegExp(F + '-?radius', 'i'))) || (m = t.match(/(\d+)-(?:foot|ft)-radius/i))) return { shape: 'circle', sizeFt: +m[1], label: m[1] + ' ft radius' };
    return null;
  }
  function costOfCast(cast) {
    const s = String(cast || '').toLowerCase().trim();
    if (/^(1\s*)?bonus\s*action/.test(s)) return 'bonus';
    if (/^(1\s*)?reaction/.test(s)) return 'reaction';
    if (/^1\s*action/.test(s)) return 'action';
    // 1 minute: castable in a fight by spending your action on 10 turns in a row (PHB "Longer casting times")
    if (/^1\s*minute/.test(s)) return 'minute';
    return null; // 10 minutes, 1 hour, 8 hours...: too long for a fight, so no card
  }
  const LONG_TURNS = 10;
  const tierOf = L => (L >= 17 ? 4 : L >= 11 ? 3 : L >= 5 ? 2 : 1);

  // Eldritch invocations that change Eldritch Blast (Agonizing Blast is already in the damage)
  function eldritchNotes(c) {
    const inv = id => has('hasInvocation') && hasInvocation(c, id);
    const n = [];
    if (inv('agonizing-blast')) n.push('Agonizing Blast: your CHA ' + fmt(mod(c, 'cha')) + ' is already in each beam\'s damage.');
    if (inv('repelling-blast')) n.push('Repelling Blast: each beam that hits can push the target 10 ft away.');
    if (inv('grasp-of-hadar')) n.push('Grasp of Hadar: once a turn, a hit can pull the target 10 ft toward you.');
    if (inv('lance-of-lethargy')) n.push('Lance of Lethargy: once a turn, a hit cuts its speed by 10 ft.');
    if (inv('eldritch-spear')) n.push('Eldritch Spear: range 300 ft.');
    return n.length ? ' <span class="card-note">' + n.join(' ') + '</span>' : '';
  }
  // Metamagic the sorcerer chose, as "Add if it applies" chips on their spell cards (Quickened and Twinned have their own cards)
  const MM_CHIPS = {
    careful: { label: 'Careful', small: '1 pt', test: (sp, cd) => /save/i.test(cd.add), note: 'Careful Spell (1 sorcery point): up to {cha} creatures you pick succeed on the save automatically.' },
    distant: { label: 'Distant', small: '1 pt', test: sp => !/^self/i.test(sp.range || ''), note: 'Distant Spell (1 sorcery point): double the range, or a touch spell reaches 30 ft.' },
    empowered: { label: 'Empowered', small: '1 pt', test: (sp, cd) => /damage|d\d/i.test(cd.roll + cd.add), note: 'Empowered Spell (1 sorcery point): reroll up to {cha} damage dice and keep the new rolls.' },
    extended: { label: 'Extended', small: '1 pt', test: sp => /minute|hour/i.test(sp.duration || ''), note: 'Extended Spell (1 sorcery point): the spell lasts twice as long.' },
    heightened: { label: 'Heightened', small: '3 pts', test: (sp, cd) => /save/i.test(cd.add), note: 'Heightened Spell (3 sorcery points): one target has disadvantage on its first save.' },
    subtle: { label: 'Subtle', small: '1 pt', test: () => true, note: 'Subtle Spell (1 sorcery point): no words or gestures, so nobody notices you casting.' },
    seeking: { label: 'Seeking', small: '2 pts', test: (sp, cd) => /spell attack|d20/i.test(cd.add), note: 'Seeking Spell (2 sorcery points): if the attack misses, reroll it.' },
    transmuted: { label: 'Transmuted', small: '1 pt', test: (sp, cd) => /acid|cold|fire|lightning|poison|thunder/i.test(cd.roll + cd.add), note: 'Transmuted Spell (1 sorcery point): switch the damage to acid, cold, fire, lightning, poison or thunder.' },
  };
  function addMetamagicChips(c, card, sp) {
    if (c.class !== 'sorcerer' || (c.level || 1) < 3 || !has('choicePicks') || card.withChips) return;
    const chips = choicePicks(c, 'metamagic').filter(id => MM_CHIPS[id] && MM_CHIPS[id].test(sp, card)).map(id => ({ id: 'mm-' + id, label: MM_CHIPS[id].label, small: MM_CHIPS[id].small }));
    if (!chips.length) return;
    const base = { add: card.add, roll: card.roll }, cha = String(Math.max(1, mod(c, 'cha')));
    card.chips = chips;
    card.withChips = on => ({ roll: base.roll, add: base.add + [...on].filter(k => k.startsWith('mm-')).map(k => ' <span class="card-note">' + MM_CHIPS[k.slice(3)].note.replace('{cha}', cha) + '</span>').join('') });
  }

  function spellCard(c, sp, si) {
    let cost = costOfCast(sp.cast);
    if (!cost) return null;
    const long = cost === 'minute';
    if (long) cost = 'action';
    const ritual = /ritual/i.test(sp.cast || '') || sp.ritual === true;
    const L = sp.level || 0, d = sp.detail || '', all = (sp.desc || '') + ' ' + d;
    const conc = /concentration/i.test(sp.duration || '');
    const area = areaOf(sp);
    const ac = acOf(c);
    const lvlTag = L ? ' · ' + ord(L) : '';
    let roll = '', add = '', icon = 'sparkle', pri = 6;
    const tier = tierOf(c.level || 1);
    // projectiles
    let shots = 0, shotWord = '';
    const pm = d.match(/\b(two|three|four|five)\s+(?:glowing\s+)?(darts|rays|beams|bolts)/i);
    if (pm) { shots = WORDNUM[pm[1].toLowerCase()]; shotWord = pm[2].toLowerCase(); }
    if (L === 0 && /beam/i.test(d) && /\d+ beams|beams at/i.test(d)) { shots = tier; shotWord = 'beams'; }
    const atkM = all.match(/(melee|ranged) spell attack/i);
    const saveM = d.match(RE_SAVE) || (sp.desc || '').match(RE_SAVE);
    const dm = d.match(RE_DMG);
    const hm = d.match(RE_HEAL);
    let dmgText = '', type = '';
    if (dm) {
      let n = +dm[1];
      if (L === 0 && shotWord !== 'beams' && /increase|5th|at higher levels/i.test(d)) n *= tier;
      const plus = dm[3] ? (/\d/.test(dm[4]) ? '+' + dm[4] : (si ? dmgStr('', si.mod) : '')) : '';
      type = (dm[5] || (/chosen/i.test(dm[0]) ? 'of the type you choose' : '')).toLowerCase();
      dmgText = n + 'd' + dm[2] + plus;
      if (sp.id === 'eldritch-blast' && has('hasInvocation') && hasInvocation(c, 'agonizing-blast')) dmgText += dmgStr('', mod(c, 'cha'));   // Agonizing Blast
      icon = TYPE_ICON[type] || 'sparkle';
    }
    const saveAb = saveM ? (ABN[saveM[1].toLowerCase().slice(0, 3)] || saveM[1]) : '';
    const saveShort = saveAb.slice(0, 3);
    if (area) icon = { cone: 'cone', circle: 'burst', cube: 'cube', line: 'line' }[area.shape];
    if (sp.id === 'magic-missile') {
      const use = slotFor(c, 1), darts = 3 + Math.max(0, (use ? use.level : 1) - 1);
      roll = darts + ' × 1d4+1 force';
      add = 'No attack roll: the darts always hit. Each dart deals <b>1d4+1</b> force. You make <b>' + darts + ' darts</b>' + (use && use.level > 1 ? ' with a ' + ord(use.level) + '-level slot' : '') + '; split them between targets as you like.';
      icon = 'darts'; pri = 2;
    } else if (sp.id === 'shield') {
      roll = '+5 AC until your turn';
      add = 'Use it when an attack hits you. Your AC becomes <b>' + (ac + 5) + '</b> until the start of your next turn, which may turn the hit into a miss. It also stops Magic Missile.';
      icon = 'shield'; pri = 2;
    } else if (atkM && si) {
      const n = shots > 1 ? shots : 1;
      roll = fmt(si.atk) + (dmgText ? ' · ' + (n > 1 ? n + ' × ' : '') + dmgText + (type && type.length < 10 ? ' ' + type : '') : '');
      add = (n > 1 ? 'Make <b>' + n + '</b> attacks (' + shotWord + '). For each, roll' : 'Roll') + ' a d20 and add <b>' + fmt(si.atk) + '</b>.' + (dmgText ? ' If you hit, roll <b>' + dmgText + '</b>' + (type ? ' ' + h(type) : '') + ' damage.' : '');
      if (/toll/i.test(sp.id) || /1d12/.test(d) && /missing any hit points/i.test(d)) add += ' If the target is already hurt, roll <b>' + dmgText.replace(/d8/, 'd12') + '</b> instead.';
      pri = L === 0 ? 1 : 2;
    } else if (saveM && si) {
      const half = /half/i.test(d);
      roll = (area ? area.label : 'DC ' + si.dc + ' ' + saveShort) + (dmgText ? ' · ' + (area ? 'DC ' + si.dc : dmgText) : area ? ' · DC ' + si.dc : '');
      if (!dmgText && !area) roll = 'DC ' + si.dc + ' ' + saveShort + ' save';
      if (dmgText && !area) roll = 'DC ' + si.dc + ' ' + saveShort + ' · ' + dmgText + (type && type.length < 10 ? ' ' + type : '');
      add = (area ? 'Each creature in the ' + area.shape.replace('circle', 'area') : 'The target') + ' makes a <b>' + saveAb + '</b> save against <b>DC ' + si.dc + '</b>.';
      if (dmgText) add += ' On a fail ' + (area ? 'they take' : 'it takes') + ' <b>' + dmgText + '</b>' + (type ? ' ' + h(type) : '') + (half ? ', half as much on a success.' : '.');
      else add += ' You roll nothing; the DM rolls their save.';
      if (/toll/i.test(sp.id)) add += ' If it is already hurt, roll <b>' + dmgText.replace(/d8/, 'd12') + '</b> instead.';
      pri = dmgText ? (L === 0 ? 1 : 2) : 5;
    } else if (hm && si) {
      const heal = hm[1] + (hm[2] ? dmgStr('', si.mod) : '');
      let extra = '';
      if (has('activeSub') && activeSub(c)?.healBonus && L >= 1) { const use = slotFor(c, L); extra = ' Disciple of Life: add <b>+' + (2 + (use ? use.level : L)) + '</b>.'; }
      roll = 'Heals ' + heal;
      add = 'Roll <b>' + heal + '</b>: that many hit points come back.' + extra;
      icon = 'heart'; pri = 3;
    } else if (dmgText) {
      roll = (shots > 1 ? shots + ' × ' : '') + dmgText + (type && type.length < 10 ? ' ' + type : '');
      add = 'Roll <b>' + dmgText + '</b>' + (type ? ' ' + h(type) : '') + ' damage.';
      pri = 4;
    } else {
      roll = String(sp.desc || sp.range || '').replace(/\.$/, '');
      if (roll.length > 40) roll = roll.slice(0, 38).replace(/[\s,]+\S*$/, '') + '…';
      const first = (String(d).match(/^[^.]*\./) || [sp.desc || ''])[0];
      add = 'No roll needed. ' + h(first);
    }
    if (sp.id === 'eldritch-blast') add += eldritchNotes(c);
    const higher = (d.match(/At higher levels:?[^.]*\./i) || [])[0];
    if (higher && L > 0) add += ' <span class="card-note">' + h(higher) + '</span>';
    if (conc) add += ' <span class="card-note">Needs concentration: casting another concentration spell ends this one.</span>';
    const footBits = [sp.id === 'shield' ? 'When an attack hits you' : /^Self/i.test(sp.range || '') && area ? area.label : sp.range];
    if (long) footBits.unshift('Takes 1 minute: your action for ' + LONG_TURNS + ' turns');
    if (conc) footBits.push('Concentration');
    if (L) footBits.push(slotsLine(c, L));
    let what = (sp.desc || '') + (L ? ' Uses one ' + ord(L) + '-level slot.' : ' A cantrip: cast it as often as you like.');
    if (long) {
      what += ' Casting takes 1 minute: spend your action on each of ' + LONG_TURNS + ' turns in a row (mark it used each turn) and keep your concentration the whole time. If your concentration breaks, the spell fails and you keep the slot: press Stop casting.';
      add += ' <span class="card-note">The spell happens at the end of your ' + ord(LONG_TURNS) + ' turn of casting.</span>';
    }
    if (ritual) what += ' Can also be cast as a ritual (+10 minutes, no slot) outside combat.';
    return { id: 's-' + sp.id, kind: 'spell', cost, costLabel: COST_LABEL[cost] + (long ? ' · 1 min' : '') + lvlTag, name: sp.name, roll, foot: footBits.filter(Boolean).join(' · '),
      add, what, slotLevel: L || undefined, area: area ? { shape: area.shape, sizeFt: area.sizeFt } : undefined, areaLabel: area ? area.label : '',
      icon: svg(icon), pri: long ? 9 : L && !slotFor(c, L) ? pri + 3 : pri, conc, long: long || undefined };
  }

  // ---------- class and race features ----------
  function resCard(c, resId, n) {
    const r = resources(c).find(x => x.id === resId);
    return r ? { resId, resCost: n || 1, resName: r.name, resLeft: resLeftOf(c, r), resMax: r.max, resPool: r.pool } : {};
  }
  const resFoot = rc => (rc.resId ? (rc.resPool ? rc.resLeft + ' of ' + rc.resMax + ' left' : rc.resLeft + ' of ' + rc.resMax + ' ' + shortRes(rc.resName)) : '');
  const shortRes = n => String(n || '').replace(/ \(.*\)$/, '').replace(/ Points?$/, '').replace(/^Superiority Dice$/, 'dice');
  function feat(o) { return Object.assign({ kind: 'feature', costLabel: COST_LABEL[o.cost] }, o, { icon: svg(o.icon || 'sparkle') }); }

  function classCards(c, si) {
    const out = [], L = c.level || 1, pb = pbOf(c), F = features(c), names = new Set(F.map(f => f.name));
    const done = new Set();
    const take = name => done.add(name);
    switch (c.class) {
      case 'barbarian': {
        const rc = resCard(c, 'rage');
        out.push(feat(Object.assign({ id: 'f-rage', cost: 'bonus', name: 'Rage', roll: '+' + rageBonus(c) + ' melee damage', icon: 'horns', pri: 1,
          foot: '1 minute · ' + resFoot(rc), add: 'Use a bonus action to rage. For a minute: add <b>+' + rageBonus(c) + '</b> to melee weapon damage with Strength, advantage on Strength checks and saves, and you take half damage from bludgeoning, piercing and slashing.',
          what: 'You can\'t cast spells while raging. It ends early if you don\'t attack or take damage for a turn.' }, rc)));
        take('Rage');
        if (L >= 2) out.push(feat({ id: 'f-reckless', cost: 'free', name: 'Reckless Attack', roll: 'Advantage on your attacks', icon: 'horns', pri: 5, noEconomy: true,
          foot: 'On your first attack this turn', add: 'Before your first attack, choose to be reckless: roll your Strength melee attacks <b>with advantage</b> (two d20s, keep the higher) this turn.',
          what: 'The catch: attacks against you have advantage until your next turn.' }));
        take('Reckless Attack');
        break;
      }
      case 'bard': {
        const die = 'd' + (L >= 15 ? 12 : L >= 10 ? 10 : L >= 5 ? 8 : 6), rc = resCard(c, 'inspiration');
        out.push(feat(Object.assign({ id: 'f-inspire', cost: 'bonus', name: 'Bardic Inspiration', roll: 'Give an ally a ' + die, icon: 'note', pri: 2,
          foot: '60 ft · ' + resFoot(rc), add: 'Pick an ally within 60 ft who can hear you. They get a <b>' + die + '</b> to add to one attack, check or save in the next 10 minutes.',
          what: 'Tell the ally; they choose when to use it, after they roll but before the DM says how it went.' }, rc)));
        take('Bardic Inspiration');
        break;
      }
      case 'cleric': if (L >= 2 && si) {
        const rc = resCard(c, 'channel');
        out.push(feat(Object.assign({ id: 'f-turn', cost: 'action', name: 'Turn Undead', roll: 'DC ' + si.dc + ' Wis · 30 ft', icon: 'sun', pri: 4,
          foot: 'Channel Divinity · ' + resFoot(rc), add: 'Each undead within 30 ft that can see or hear you makes a <b>Wisdom</b> save against <b>DC ' + si.dc + '</b>. On a fail it must flee from you for a minute or until it takes damage.',
          what: 'Very useful in Barovia. Uses your Channel Divinity.' }, rc)));
        take('Turn Undead'); take('Channel Divinity');
        F.filter(f => /^Channel Divinity:/i.test(f.text)).forEach(f => { take(f.name);
          out.push(feat(Object.assign({ id: 'f-' + slug(f.name), cost: 'action', name: f.name, roll: 'Channel Divinity', icon: 'sun', pri: 4, foot: resFoot(rc),
            add: h(f.text.replace(/^Channel Divinity:\s*/i, '')), what: 'A ' + h(f.src || 'domain') + ' power. Uses your Channel Divinity and your action.' }, rc))); });
      } break;
      case 'druid': if (L >= 2) {
        const rc = resCard(c, 'wild-shape'), f = F.find(x => x.name === 'Wild Shape');
        out.push(feat(Object.assign({ id: 'f-wild', cost: c.subclass === 'Circle of the Moon' ? 'bonus' : 'action', name: 'Wild Shape', roll: 'Become a beast', icon: 'paw', pri: 4,
          foot: resFoot(rc), add: h(f ? f.text.replace(/^Action:\s*/, '') : 'Turn into a beast you have seen.') + ' Use the beast\'s stat block; when it drops to 0 HP you change back.',
          what: 'Ask the DM for the beast\'s stats.' }, rc)));
        take('Wild Shape');
      } break;
      case 'fighter': {
        const sw = resCard(c, 'second-wind');
        out.push(feat(Object.assign({ id: 'f-second-wind', cost: 'bonus', name: 'Second Wind', roll: 'Heal 1d10+' + L, icon: 'heart', pri: 2,
          foot: resFoot(sw) || 'Once per short rest', add: 'Roll <b>1d10+' + L + '</b> and get that many hit points back.', what: 'Catch your breath in the middle of a fight. Comes back after a short rest.' }, sw)));
        take('Second Wind');
        if (L >= 2) {
          const as = resCard(c, 'action-surge');
          out.push(feat(Object.assign({ id: 'f-action-surge', cost: 'free', name: 'Action Surge', roll: 'One more action', icon: 'bolt', pri: 3, noEconomy: true, surge: true,
            foot: resFoot(as) || 'Once per short rest', add: 'Take <b>one extra action</b> this turn: attack again, cast, Dash, anything. Using it makes your action ready again.',
            what: 'A burst of effort. It costs nothing to use, and comes back after a short rest.' }, as)));
          take('Action Surge');
        }
        break;
      }
      case 'monk': {
        const md = typeof _md === 'function' ? _md(c) : 'd4';
        const dex = Math.max(mod(c, 'dex'), mod(c, 'str'));
        const atk = dex + pb, hit = '1' + md + dmgStr('', dex);
        out.push(feat({ id: 'f-unarmed', cost: 'action', name: 'Unarmed strike', roll: fmt(atk) + ' · ' + hit, icon: 'fist', pri: 2,
          foot: 'Melee · 5 ft', add: 'Roll a d20 and add <b>' + fmt(atk) + '</b>. If you hit, roll <b>' + hit + '</b> bludgeoning.' + (attackCount(c) > 1 ? ' You attack <b>twice</b> when you take the Attack action.' : ''),
          what: 'Punch, kick or headbutt. Monks hit as hard with fists as with weapons.' }));
        out.push(feat({ id: 'f-martial-arts', cost: 'bonus', name: 'Martial Arts strike', roll: fmt(atk) + ' · ' + hit, icon: 'fist', pri: 4,
          foot: 'After you attack', add: 'After you take the Attack action, make one extra unarmed strike: d20 <b>' + fmt(atk) + '</b>, then <b>' + hit + '</b> bludgeoning.',
          what: 'Free extra punch, no ki needed. Flurry of Blows gives two instead, for 1 ki.' }));
        take('Martial Arts');
        if (L >= 2) {
          const ki = n => resCard(c, 'ki', n);
          const kidc = 8 + pb + mod(c, 'wis');
          out.push(feat(Object.assign({ id: 'f-flurry', cost: 'bonus', name: 'Flurry of Blows', roll: '2 × ' + hit, icon: 'fist', pri: 1,
            foot: '1 ki · ' + resFoot(ki(1)), add: 'After you take the Attack action, spend <b>1 ki</b> for two unarmed strikes: each a d20 <b>' + fmt(atk) + '</b>, then <b>' + hit + '</b>.' + (c.subclass === 'Way of the Open Hand' && L >= 3 ? ' Open Hand: each hit can also knock the target prone (Dex save DC ' + kidc + '), push it 15 ft (Str save), or stop its reactions.' : ''),
            what: 'Two quick hits instead of one. Uses your bonus action and 1 ki.' }, ki(1))));
          out.push(feat(Object.assign({ id: 'f-patient', cost: 'bonus', name: 'Patient Defense', roll: 'Dodge as a bonus', icon: 'shield', pri: 4,
            foot: '1 ki · ' + resFoot(ki(1)), add: 'Spend <b>1 ki</b> to Dodge: until your next turn, attacks against you have disadvantage and you have advantage on Dexterity saves.',
            what: 'Go fully defensive without giving up your action.' }, ki(1))));
          out.push(feat(Object.assign({ id: 'f-step', cost: 'bonus', name: 'Step of the Wind', roll: 'Dash or Disengage', icon: 'wind', pri: 4,
            foot: '1 ki · ' + resFoot(ki(1)), add: 'Spend <b>1 ki</b> to Dash (move your speed again) or Disengage (leave without opportunity attacks). Your jumps go twice as far this turn.',
            what: 'Get in or out fast.' }, ki(1))));
          take('Ki');
          if (L >= 5) {
            out.push(feat(Object.assign({ id: 'f-stun', cost: 'free', name: 'Stunning Strike', roll: 'DC ' + kidc + ' Con', icon: 'swirl', pri: 4, noEconomy: true,
              foot: '1 ki · on a hit', add: 'When you hit with a melee attack, spend <b>1 ki</b>: the target makes a <b>Constitution</b> save against <b>DC ' + kidc + '</b> or is stunned until the end of your next turn.',
              what: 'A stunned creature can\'t act and attacks against it have advantage.' }, ki(1))));
            take('Stunning Strike');
          }
        }
        if (L >= 3) {
          const red = '1d10' + fmt(mod(c, 'dex') + L).replace('−', '-');
          out.push(feat({ id: 'f-deflect', cost: 'reaction', name: 'Deflect Missiles', roll: 'Reduce by ' + red, icon: 'hand', pri: 3,
            foot: 'When a ranged weapon hits you', add: 'When a ranged weapon attack hits you, roll <b>' + red + '</b> and take that much less damage. If it drops to 0 you catch it, and can spend 1 ki to throw it back.',
            what: 'Snatch arrows out of the air.' }));
          take('Deflect Missiles');
        }
        break;
      }
      case 'paladin': {
        const loh = resCard(c, 'lay-on-hands');
        out.push(feat(Object.assign({ id: 'f-lay', cost: 'action', name: 'Lay on Hands', roll: 'Heal from your pool', icon: 'hand', pri: 3, poolNote: true,
          foot: loh.resId ? loh.resLeft + ' of ' + loh.resMax + ' HP left' : '', add: 'Touch a creature and give back any number of hit points from your pool, or spend 5 to cure a disease or poison. No dice: you choose the number.',
          what: 'Take the points off your pool on the sheet; this card only marks your action used.' }, loh, { resCost: 0 })));
        take('Lay on Hands');
        const ds = resCard(c, 'divine-sense');
        out.push(feat(Object.assign({ id: 'f-sense', cost: 'action', name: 'Divine Sense', roll: 'Sense undead within 60 ft', icon: 'eye', pri: 6,
          foot: resFoot(ds), add: 'Until the end of your next turn you know where any celestial, fiend or undead within 60 ft is, unless it is behind total cover.', what: 'Useful when something feels wrong in a room.' }, ds)));
        take('Divine Sense');
        if (L >= 2 && !(c.spells || []).includes('divine-smite')) {
          out.push(feat({ id: 'f-smite', cost: 'free', name: 'Divine Smite', roll: '+2d8 radiant on a hit', icon: 'sun', pri: 2, noEconomy: true, smite: true,
            foot: slotsLine(c, 1), add: 'When you hit with a melee weapon, spend a spell slot: add <b>2d8</b> radiant, <b>+1d8</b> per slot level above 1st (max 5d8), and <b>+1d8</b> more against undead or fiends.',
            what: 'Decide after you hit. It costs a spell slot, not an action.' }));
          take('Divine Smite');
        }
        break;
      }
      case 'rogue': {
        const sd = sneakDice(c);
        out.push(feat({ id: 'f-sneak', cost: 'free', name: 'Sneak Attack', roll: '+' + sd + ' once per turn', icon: 'blade', pri: 1,
          foot: 'Advantage, or an ally next to the target', add: 'When you hit with a finesse or ranged weapon, add <b>' + sd + '</b> to the damage. Once per turn.',
          what: 'You need advantage on the attack, or an ally standing next to the target (and no disadvantage).' }));
        take('Sneak Attack');
        if (L >= 2) {
          const fast = c.subclass === 'Thief' && L >= 3;
          out.push(feat({ id: 'f-cunning', cost: 'bonus', name: 'Cunning Action', roll: fast ? 'Dash, Disengage, Hide, Use' : 'Dash, Disengage or Hide', icon: 'boot', pri: 2,
            foot: 'Hit, then slip away', add: 'Use your bonus action to <b>Dash</b>, <b>Disengage</b> or <b>Hide</b>' + (fast ? ', or (Fast Hands) <b>use an object</b>, pick a lock or disarm a trap' : '') + '.' + (skill(c, 'Stealth') != null ? ' Hiding: roll Stealth, d20 <b>' + fmt(skill(c, 'Stealth')) + '</b>.' : ''),
            what: 'Rogues move fast. Attack, then Disengage and walk off without being hit.' }));
          take('Cunning Action'); take('Fast Hands');
        }
        break;
      }
      case 'sorcerer': if (L >= 3) {
        const picked = has('choicePicks') ? choicePicks(c, 'metamagic') : [];
        const known = picked.length ? picked : Array.isArray(c.metamagic) && c.metamagic.length ? c.metamagic.map(x => String(x).toLowerCase()) : null;
        const knows = k => !known || known.some(x => x.includes(k));
        const tag = known ? '' : ' (if you chose it)';
        if (knows('quick')) out.push(feat(Object.assign({ id: 'f-quickened', cost: 'bonus', name: 'Quickened Spell', roll: '2 sorcery points', icon: 'hourglass', pri: 4,
          foot: 'Cast a 1-action spell as a bonus' + tag, add: 'Spend <b>2 sorcery points</b>. A spell that takes an action takes your bonus action instead.',
          what: 'Metamagic: cast faster. You still can only cast one levelled spell in a turn; the other can be a cantrip.' }, resCard(c, 'sorcery', 2))));
        if (knows('twin')) out.push(feat(Object.assign({ id: 'f-twinned', cost: 'free', name: 'Twinned Spell', roll: 'Points = spell level', icon: 'sparkle', pri: 6, noEconomy: true,
          foot: 'A spell that targets one creature' + tag, add: 'Spend sorcery points equal to the spell\'s level (<b>1</b> for a cantrip) to aim it at a second creature too.',
          what: 'Metamagic: one spell, two targets. Take the points off on your sheet.' }, resCard(c, 'sorcery', 0))));
        take('Metamagic');
      } break;
      case 'warlock': {
        // Pact of the Blade: summon the weapon (Thirsting Blade, Lifedrinker and Eldritch Smite noted)
        if (has('pactBoon') && pactBoon(c) === 'blade') {
          const inv = id => has('hasInvocation') && hasInvocation(c, id);
          const extra = [inv('thirsting-blade') ? 'You attack <b>twice</b> with it when you take the Attack action (Thirsting Blade).' : '',
            inv('lifedrinker') ? 'Each hit deals <b>' + dmgStr('', Math.max(1, mod(c, 'cha'))) + '</b> extra necrotic (Lifedrinker).' : '',
            inv('eldritch-smite') ? 'On a hit, spend a warlock slot for <b>+1d8 force plus 1d8 per slot level</b> and you may knock it prone (Eldritch Smite).' : '',
            inv('improved-pact-weapon') ? 'It is +1 to hit and damage if not already magic (Improved Pact Weapon).' : ''].filter(Boolean).join(' ');
          out.push(feat({ id: 'f-pact-blade', cost: 'action', name: 'Pact weapon', roll: 'Summon it to your hand', icon: 'blade', pri: 6,
            foot: 'Pact of the Blade', add: 'Use your action to make your pact weapon appear in your hand (any melee weapon). You are proficient with it and it counts as magical. Attack with its weapon card.' + (extra ? ' ' + extra : ''),
            what: 'You only need to do this once: it stays until you dismiss it or drop it for long. Add the weapon you use under Weapons so it gets a card.' }));
          take('Pact of the Blade');
        }
        break;
      }
    }
    // Everything else whose text starts with "Action:", "Bonus action:" or "Reaction:"
    F.forEach(f => {
      if (done.has(f.name)) return;
      const m = String(f.text || '').match(/^(Bonus action|Action|Reaction)\b([^:]*):\s*/i);
      if (!m) return;
      out.push(genericFeature(c, f.name, f.text, m, f.src));
    });
    return out;
  }
  function genericFeature(c, name, text, m, src) {
    const cost = /^bonus/i.test(m[1]) ? 'bonus' : /^reaction/i.test(m[1]) ? 'reaction' : 'action';
    const body = text.slice(m[0].length), extra = m[2].replace(/^,\s*/, '').trim();
    let rc = {};
    const r = resources(c).find(x => x.name.toLowerCase().startsWith(name.toLowerCase()));
    if (r) rc = resCard(c, r.id, 1);
    let km;
    if (/bardic inspiration/i.test(text)) rc = resCard(c, 'inspiration', 1);
    if ((km = text.match(/(\d+) sorcery points?/i))) rc = resCard(c, 'sorcery', +km[1]);
    if ((km = text.match(/(\d+) ki\b/i))) rc = resCard(c, 'ki', +km[1]);
    const short = body.split(/[.;(]/)[0];
    return feat(Object.assign({ id: 'f-' + slug(name), cost, name, roll: short.length > 34 ? short.slice(0, 32).replace(/\s+\S*$/, '') + '…' : short, icon: cost === 'reaction' ? 'shield' : 'sparkle', pri: cost === 'reaction' ? 4 : 5,
      foot: [extra, resFoot(rc)].filter(Boolean).join(' · ') || (src || ''), add: h(body), what: (src ? h(src) + ' feature.' : 'A feature.') + (rc.resId ? ' Uses ' + (rc.resCost > 1 ? rc.resCost + ' ' : 'one ') + shortRes(rc.resName).toLowerCase() + '.' : '') }, rc));
  }
  function raceCards(c) {
    const out = [], traits = (typeof RACE_TRAITS !== 'undefined' && RACE_TRAITS[c.race]) || [];
    traits.forEach(t => {
      if (t.name === 'Breath Weapon') {
        const L = c.level || 1, dice = (L >= 16 ? 5 : L >= 11 ? 4 : L >= 6 ? 3 : 2) + 'd6', dc = 8 + mod(c, 'con') + pbOf(c);
        const anc = has('dragonAncestry') ? dragonAncestry(c) : null;   // chosen in Choices
        if (anc) {
          out.push(feat({ id: 'r-breath', cost: 'action', name: 'Breath Weapon', roll: 'DC ' + dc + ' ' + anc.save.toUpperCase() + ' · ' + dice + ' ' + anc.type, icon: anc.shape === 'line' ? 'line' : 'cone', pri: 3,
            area: anc.shape === 'line' ? { shape: 'line', sizeFt: 30 } : { shape: 'cone', sizeFt: 15 }, areaLabel: anc.shape === 'line' ? '5 by 30 ft line' : '15 ft cone',
            foot: 'Once per short rest · ' + (anc.shape === 'line' ? '5 by 30 ft line' : '15 ft cone'), add: 'Creatures in the ' + (anc.shape === 'line' ? '5 by 30 ft line' : '15 ft cone') + ' make a <b>' + (anc.save === 'con' ? 'Constitution' : 'Dexterity') + '</b> save against <b>DC ' + dc + '</b>. They take <b>' + dice + '</b> ' + anc.type + ', half on a success.',
            what: anc.name + ' dragon ancestry. It comes back after a short or long rest. You also resist ' + anc.type + ' damage.' }));
          return;
        }
        out.push(feat({ id: 'r-breath', cost: 'action', name: 'Breath Weapon', roll: 'DC ' + dc + ' · ' + dice, icon: 'cone', pri: 3,
          foot: 'Once per short rest', add: 'Creatures in your ancestry\'s area (a 15 ft cone or a 5 by 30 ft line) make a save against <b>DC ' + dc + '</b> (Dex for fire, lightning and acid; Con for cold and poison). They take <b>' + dice + '</b>, half on a success.',
          what: 'Your dragon ancestry\'s breath. It comes back after a short or long rest.' }));
        return;
      }
      const m = String(t.text || '').match(/^(Bonus action|Action|Reaction)\b([^:]*):\s*/i);
      if (m) out.push(genericFeature(c, t.name, t.text, m, 'Race'));
    });
    return out;
  }

  function bestMelee(c) {
    const ws = (c.weapons || []).map(id => LIST('WEAPONS').find(w => w.id === id)).filter(w => w && w.range !== 'Ranged');
    let best = null;
    ws.forEach(w => { const a = attackOf(c, w); if (!best || a.atk > best.a.atk) best = { w, a }; });
    return best;
  }

  // ---------- the whole hand ----------
  function build(char) {
    if (!char) return [];
    const c = norm(char), si = spellInfo(c), cards = [];
    // weapons, best attack first
    const ws = (c.weapons || []).map(id => LIST('WEAPONS').find(w => w.id === id)).filter(Boolean);
    const die = w => +(String(attackOf(c, w).dmg).match(/d(\d+)/) || [0, 0])[1];
    ws.sort((a, b) => attackOf(c, b).atk - attackOf(c, a).atk || die(b) - die(a));
    // best melee first, then best ranged
    const firstM = ws.findIndex(w => w.range !== 'Ranged');
    if (firstM > 0) ws.unshift(ws.splice(firstM, 1)[0]);
    const firstR = ws.findIndex(w => w.range === 'Ranged');
    if (firstR > 1) ws.splice(1, 0, ws.splice(firstR, 1)[0]);
    ws.forEach((w, i) => cards.push(weaponCard(c, w, i)));
    // two-weapon fighting: two light melee weapons
    const light = ws.filter(w => (W_EXTRA[w.id] || {}).light && w.range !== 'Ranged');
    if (light.length >= 2) {
      const w = light[1], a = attackOf(c, w), P = dmgParts(a);
      // no ability bonus to off-hand damage (a negative one still applies), unless Two-Weapon Fighting style
      const twf = styleOn(c, 'two-weapon');
      const offFlat = twf || P.mod < 0 ? P.flat : P.magic;
      const chips = attackChips(c, w, false, W_EXTRA[w.id] || {}, true);
      const make = on => {
        const offDmg = dmgStr(P.dice, offFlat + chipFlat(on, c, true)) + extraDice(on, c);
        return { roll: fmt(a.atk) + (on.has('reckless') ? ' adv' : '') + ' · ' + offDmg,
          add: 'After you attack with a light weapon in one hand, attack with the ' + h(w.name.toLowerCase()) + ' in the other: ' + (on.has('reckless') ? 'two d20s (keep the higher)' : 'd20') + ' <b>' + fmt(a.atk) + '</b>, then <b>' + h(offDmg) + '</b>' +
            (twf ? '. <span class="card-note">Two-Weapon Fighting: your ability modifier is already in the damage.</span>' : ' (no ability bonus to this damage).') };
      };
      const base = make(new Set());
      cards.push({ id: 'w-offhand', kind: 'weapon', cost: 'bonus', costLabel: 'Bonus', name: 'Off-hand ' + w.name.toLowerCase(), roll: base.roll, foot: 'After attacking with a light weapon',
        add: base.add, chips: chips.length ? chips : undefined, withChips: chips.length ? make : undefined,
        what: 'Two-weapon fighting. Uses your bonus action.', icon: svg('blade'), iconTone: 'weapon', pri: 5 });
    }
    // spells
    const ids = has('allSpellIds') ? allSpellIds(c) : c.spells || [];
    const sps = ids.map(id => LIST('SPELLS').find(s => s.id === id)).filter(Boolean).sort((a, b) => a.level - b.level);
    let lead = false;
    const longSpells = [];
    sps.forEach(sp => {
      const card = spellCard(c, sp, si);
      if (!card) return;
      addMetamagicChips(c, card, sp);
      if (card.long) { longSpells.push(card); return; }   // 1-minute spells go last (usually behind "More")
      // one damage cantrip leads; the others wait a little
      if (!card.slotLevel && card.pri === 1) { if (lead) card.pri = 3; lead = true; }
      cards.push(card);
    });
    // casters with a damage cantrip reach for it before their weapon
    if (lead) cards.forEach(x => { if (x.kind === 'weapon') x.pri = Math.max(x.pri, 4); });
    // features
    classCards(c, si).forEach(x => cards.push(x));
    raceCards(c).forEach(x => cards.push(x));
    // magic items and bag consumables (js/items.js): Boots of Speed, potions, holy water...
    if (window.Items && Items.cards) { try { Items.cards(c).forEach(x => cards.push(feat(x))); } catch (e) { console.warn('Items cards', e); } }
    // Protection fighting style: needs a shield in hand
    if (styleOn(c, 'protection') && c.shield) cards.push(feat({ id: 'f-protection', cost: 'reaction', name: 'Protection', roll: 'Disadvantage on an attack', icon: 'shield', pri: 3,
      foot: 'Ally within 5 ft · with your shield', add: 'When a creature you can see attacks someone <b>other than you</b> who is within 5 ft of you, use your reaction to give that attack roll <b>disadvantage</b>.',
      what: 'Fighting style: step in with your shield to cover a friend. Say it before the DM rolls the attack.' }));
    // opportunity attack and everyday actions
    const bm = bestMelee(c);
    const isMonk = c.class === 'monk';
    let oa;
    if (bm) oa = { atk: bm.a.atk, dmg: bm.a.dmg, with: bm.w.name.toLowerCase() };
    else if (isMonk) { const d = Math.max(mod(c, 'dex'), mod(c, 'str')); oa = { atk: d + pbOf(c), dmg: '1' + (typeof _md === 'function' ? _md(c) : 'd4') + dmgStr('', d), with: 'unarmed strike' }; }
    else { const s = mod(c, 'str'); oa = { atk: s + pbOf(c), dmg: String(Math.max(1, 1 + s)), with: 'unarmed strike' }; }
    cards.push({ id: 'b-opportunity', kind: 'basic', cost: 'reaction', costLabel: 'Reaction', name: 'Opportunity attack', roll: fmt(oa.atk) + ' · ' + oa.dmg, foot: 'When a foe leaves your reach',
      add: 'When a creature you can see moves out of your reach, make one melee attack with your ' + h(oa.with) + ': d20 <b>' + fmt(oa.atk) + '</b>, then <b>' + h(oa.dmg) + '</b>.' + (c.class === 'rogue' ? ' Sneak Attack can apply if you haven\'t used it this turn.' : ''),
      what: 'Enemies that walk away from you without Disengaging give you a free swing. Uses your reaction.', icon: svg('blade'), iconTone: 'weapon', pri: 4 });
    const st = skill(c, 'Stealth');
    cards.push({ id: 'b-everyday', kind: 'basic', cost: 'action', costLabel: 'Action', name: 'Everyday actions', roll: 'Dash, Dodge, Disengage…', foot: 'Help, Hide, Ready, Use an object',
      add: '<b>Dash</b>: move your speed again (' + speedOf(c) + ' ft). <b>Dodge</b>: attacks against you have disadvantage until your next turn. <b>Disengage</b>: move away without opportunity attacks. <b>Help</b>: an ally gets advantage on their next check or attack. <b>Hide</b>: roll Stealth' + (st != null ? ', d20 <b>' + fmt(st) + '</b>' : '') + '. <b>Ready</b>: pick a trigger and an action; when it happens, use your reaction to do it. <b>Use an object</b>: drink a potion, open a door, pull a lever.',
      what: 'Things anyone can do with their action. Not sure what to do? Dodge is always a safe choice.', icon: svg('hourglass'), pri: 4 });
    longSpells.forEach(x => cards.push(x));
    cards.forEach((x, i) => { x._i = i; });
    return cards;
  }

  // ---------- chips and long casts: local to this laptop, never saved ----------
  // chipStore[charId] = { turn, on: { cardId: Set(chipId) } }, cleared when the turn changes
  const chipStore = {};
  const longStore = {};   // charId|cardId -> { n: turns of a 1-minute cast already spent, slot: level spent on turn 1 }
  function turnKey(isTurn) {
    let cb = null;
    try { cb = window.Session && Session.combat ? Session.combat() : null; } catch (e) { cb = null; }
    return (cb && cb.on ? cb.round + '.' + cb.turn : '-') + '|' + (isTurn ? 1 : 0);
  }
  function syncChipTurn(charId, isTurn) {
    const k = turnKey(isTurn), s = chipStore[charId];
    if (!s || s.turn !== k) chipStore[charId] = { turn: k, on: {} };
  }
  const chipsOn = (charId, cardId) => (chipStore[charId] && chipStore[charId].on[cardId]) || new Set();
  // the card as it reads with its tapped chips (roll and "what to add" updated)
  function view(card, charId) {
    if (!card.withChips) return card;
    const on = chipsOn(charId, card.id);
    return on.size ? Object.assign({}, card, card.withChips(new Set(on))) : card;
  }
  const longDone = (charId, card) => (card.long && longStore[charId + '|' + card.id] ? longStore[charId + '|' + card.id].n : 0);

  // ---------- state checks ----------
  const DEF_USED = { action: false, bonus: false, reaction: false, moved: 0 };
  function cardState(char, c, card, used, isTurn) {
    const u = used || DEF_USED;
    if (card.resId && card.resCost > 0 && (card.resLeft || 0) < card.resCost) return { spent: true, stamp: card.resLeft ? 'Not enough' : 'None left' };
    if (card.slotLevel && !slotFor(c, card.slotLevel) && !longDone(char.id, card)) return { spent: true, stamp: 'No slots' };
    if (card.smite && !slotFor(c, 1)) return { spent: true, stamp: 'No slots' };
    if (!card.noEconomy && u[card.cost]) return { spent: true, stamp: 'Spent' };
    if (!isTurn && card.cost !== 'reaction') return { wait: true };
    return {};
  }

  // ---------- rendering ----------
  const views = new Set();
  let pop = null;          // the popover element
  let popFor = null;       // { el, cardId, mode }
  let lastFocus = null;

  function cardHTML(card, s, lift, open) {
    const cls = ['hand-card', 'card-' + card.cost, s.spent ? 'is-spent' : '', s.wait ? 'is-wait' : '', lift ? 'is-lift' : '', open ? 'is-open' : '', card.iconTone === 'weapon' ? 'is-weapon' : '', /\S{10,}/.test(card.name) ? 'is-longword' : ''].filter(Boolean).join(' ');
    const label = card.name + ', ' + card.costLabel + (s.spent ? ', ' + s.stamp : s.wait ? ', on your turn' : '') + '. ' + card.roll;
    return '<button type="button" class="' + cls + '" data-card="' + h(card.id) + '" aria-label="' + h(label) + '" aria-haspopup="dialog">' +
      '<span class="card-art">' + card.icon + (s.spent ? '<span class="card-stamp">' + h(s.stamp) + '</span>' : '') + '</span>' +
      '<span class="card-cost">' + h(card.costLabel) + '</span><span class="card-name">' + h(card.name) + '</span><span class="card-roll">' + h(card.roll) + '</span></button>';
  }

  function pickVisible(cards, slots) {
    if (cards.length <= slots) return { vis: cards.slice(), rest: [] };
    const n = slots - 1;
    const ranked = cards.slice().sort((a, b) => (a.pri || 9) - (b.pri || 9) || a._i - b._i);
    const chosen = new Set();
    // make sure each cost the character has shows up once if possible
    ['action', 'bonus', 'reaction', 'free'].forEach(k => { const f = ranked.find(x => x.cost === k && (x.pri || 9) <= 4); if (f && chosen.size < n) chosen.add(f); });
    ranked.forEach(x => { if (chosen.size < n) chosen.add(x); });
    const vis = cards.filter(x => chosen.has(x));
    return { vis, rest: cards.filter(x => !chosen.has(x)) };
  }
  const sortForBar = arr => arr.slice().sort((a, b) => (a.id === 'b-everyday') - (b.id === 'b-everyday') || COST_ORDER[a.cost] - COST_ORDER[b.cost] || a._i - b._i);

  function render(el, opts) {
    if (!el) return;
    opts = opts || {};
    const st = el._hand || (el._hand = {});
    st.opts = opts;
    views.add(el);
    const char = opts.char;
    if (!char) { el.innerHTML = ''; return; }
    const c = norm(char), used = opts.used || DEF_USED, isTurn = !!opts.isTurn;
    // the table may rebuild its HUD: keep an open popover by moving it to the new mount
    if (popFor && popFor.el !== el && !popFor.el.isConnected) {
      if (popFor.charId === char.id) popFor.el = el; else closePop(false);
    }
    const cards = build(char);
    st.cards = cards; st.c = c;
    const w = el.clientWidth || 800;
    const slots = Math.max(4, Math.min(8, Math.floor((w + 10) / 110)));
    const { vis, rest } = pickVisible(cards, slots);
    st.rest = rest;
    const bar = sortForBar(vis);
    syncChipTurn(char.id, isTurn);
    const states = new Map(cards.map(x => [x.id, cardState(char, c, x, used, isTurn)]));
    let lift = null;
    if (isTurn) lift = bar.find(x => x.cost === 'action' && !states.get(x.id).spent) || bar.find(x => x.cost === 'bonus' && !states.get(x.id).spent) || null;
    const openId = popFor && popFor.el === el && popFor.mode === 'card' ? popFor.cardId : null;
    let html = bar.map(x => cardHTML(view(x, char.id), states.get(x.id), lift === x, openId === x.id)).join('');
    if (rest.length) {
      const moreOpen = popFor && popFor.el === el && (popFor.mode === 'more' || (openId && rest.some(r => r.id === openId)));
      html += '<button type="button" class="hand-card card-more' + (moreOpen ? ' is-open' : '') + '" data-more="1" aria-haspopup="dialog" aria-label="' + rest.length + ' more cards">' +
        '<span class="card-art">' + svg('more') + '</span><span class="card-cost">More</span><span class="card-name">' + rest.length + ' more</span><span class="card-roll">' + h(moreHint(rest)) + '</span></button>';
    }
    // keep focus on the same card across re-renders
    const fid = document.activeElement && el.contains(document.activeElement) ? (document.activeElement.getAttribute('data-card') || (document.activeElement.hasAttribute('data-more') ? '__more' : null)) : null;
    el.classList.add('hand-bar');
    el.setAttribute('role', 'toolbar');
    el.setAttribute('aria-label', (char.name || 'Your') + ' cards');
    el.innerHTML = html;
    if (fid) { const t = fid === '__more' ? el.querySelector('[data-more]') : el.querySelector('[data-card="' + CSS.escape(fid) + '"]'); t && t.focus(); }
    if (!st.bound) {
      st.bound = true;
      el.addEventListener('click', e => {
        const b = e.target.closest('[data-card],[data-more]');
        if (!b || !el.contains(b)) return;
        if (b.hasAttribute('data-more')) { if (popFor && popFor.el === el && popFor.mode === 'more') closePop(); else openMore(el, b); return; }
        const id = b.getAttribute('data-card');
        if (popFor && popFor.el === el && popFor.cardId === id && popFor.mode === 'card') { closePop(); return; }
        openCard(el, id, b);
      });
    }
    // refresh an open popover with the new numbers
    if (popFor && popFor.el === el && pop && !pop.hidden) {
      if (popFor.mode === 'more') fillMore(el); else if (cards.some(x => x.id === popFor.cardId)) fillCard(el, popFor.cardId, true); else closePop();
    }
  }
  function moreHint(rest) {
    const k = {}; rest.forEach(r => { k[r.cost] = (k[r.cost] || 0) + 1; });
    return Object.keys(k).sort((a, b) => COST_ORDER[a] - COST_ORDER[b]).map(x => k[x] + ' ' + (x === 'free' ? 'free' : COST_LABEL[x].toLowerCase())).join(', ');
  }

  // ---------- popover ----------
  function ensurePop() {
    if (pop && document.body.contains(pop)) return pop;
    pop = document.createElement('div');
    pop.className = 'hand-pop';
    pop.hidden = true;
    pop.setAttribute('role', 'dialog');
    document.body.appendChild(pop);
    pop.addEventListener('click', onPopClick);
    return pop;
  }
  function anchor(el, btn) {
    const p = ensurePop();
    const r = el.getBoundingClientRect(), br = btn ? btn.getBoundingClientRect() : r;
    const w = Math.min(p.classList.contains('is-more') ? 440 : 380, Math.max(260, r.width - 8));
    p.style.width = w + 'px';
    const cx = br.left + br.width / 2;
    const left = Math.max(r.left + 4, Math.min(r.right - w - 4, cx - w / 2));
    p.style.left = Math.round(left) + 'px';
    const top = Math.min(r.top, br.top) - 14;
    p.style.bottom = Math.round(window.innerHeight - top) + 'px';
    p.style.maxHeight = Math.max(200, Math.round(top - 10)) + 'px';
  }
  function openCard(el, id, btn) {
    lastFocus = btn || document.activeElement;
    popFor = { el, cardId: id, mode: 'card', charId: el._hand.opts.char.id };
    const p = ensurePop();
    p.classList.remove('is-more');
    fillCard(el, id, false);
    p.hidden = false;
    anchor(el, el.querySelector('[data-card="' + CSS.escape(id) + '"]') || el.querySelector('[data-more]'));
    markOpen(el);
    const f = p.querySelector('[data-act="mark"]:not([disabled])') || p.querySelector('[data-act]');
    f && f.focus();
  }
  function markOpen(el) {
    el.querySelectorAll('.hand-card').forEach(b => b.classList.remove('is-open'));
    if (!popFor) return;
    const b = popFor.mode === 'card' ? el.querySelector('[data-card="' + CSS.escape(popFor.cardId) + '"]') : null;
    (b || (popFor.mode === 'more' || popFor.cardId ? el.querySelector('[data-more]') : null))?.classList.add('is-open');
  }
  function fillCard(el, id, keepFocus) {
    const st = el._hand, p = ensurePop();
    let card = st.cards.find(x => x.id === id);
    if (!card) return;
    const o = st.opts, char = o.char, c = st.c, s = cardState(char, c, card, o.used, !!o.isTurn);
    card = view(card, char.id);
    const on = chipsOn(char.id, card.id), done = longDone(char.id, card);
    const focusAct = keepFocus && p.contains(document.activeElement) ? document.activeElement.getAttribute('data-act') : null;
    const many = window.Session && Session.myCharIds && Session.myCharIds().length > 1;
    const u = o.used || DEF_USED;
    const econSpent = !card.noEconomy && u[card.cost];
    let slotRow = '';
    if (card.slotLevel || card.smite) {
      const L = card.slotLevel || 1, opts = [];
      slotsOf(c).forEach((t, i) => { const lv = i + 1, left = t - ((c.usedSlots || {})[lv] || 0); if (lv >= L && t > 0) opts.push({ lv, left, t }); });
      if (st.slotPick == null || !opts.some(x => x.lv === st.slotPick && x.left > 0)) st.slotPick = (opts.find(x => x.left > 0) || {}).lv;
      if (opts.length > 1 || card.smite) slotRow = '<div class="hand-pop-slots" role="group" aria-label="Slot level">Slot: ' + opts.map(x =>
        '<button type="button" class="hand-chip' + (x.lv === st.slotPick ? ' is-on' : '') + '" data-act="slot" data-lv="' + x.lv + '" aria-pressed="' + (x.lv === st.slotPick) + '"' + (x.left ? '' : ' disabled') + '>' + ord(x.lv) + ' <small>' + x.left + '/' + x.t + '</small></button>').join('') + '</div>';
    }
    let markLabel = card.surge ? 'Use Action Surge' : card.smite ? 'Spend the slot' : card.noEconomy ? 'Use it' : card.cost === 'free' ? 'Mark used this turn' : 'Mark ' + (card.cost === 'bonus' ? 'bonus action' : card.cost) + ' used';
    if (card.long) markLabel = done ? 'Cast: turn ' + (done + 1) + ' of ' + LONG_TURNS : 'Start casting' + (card.slotLevel ? ' (uses the slot)' : '');
    if (card.long && done) slotRow = '<div class="hand-pop-slots">Casting: ' + done + ' of ' + LONG_TURNS + ' turns done <button type="button" class="hand-chip" data-act="longreset">Stop casting</button></div>';
    const chipRow = card.chips && card.chips.length ? '<div class="hand-pop-chips" role="group" aria-label="Add if it applies"><span class="hand-pop-k">Add if it applies</span>' + card.chips.map(ch =>
      '<button type="button" class="hand-chip' + (on.has(ch.id) ? ' is-on' : '') + '" data-act="chip" data-chip="' + h(ch.id) + '" aria-pressed="' + on.has(ch.id) + '">' + h(ch.label) + (ch.small ? ' <small>' + h(ch.small) + '</small>' : '') + '</button>').join('') + '</div>' : '';
    let markDis = '';
    if (s.spent && !econSpent) markDis = ' disabled';
    if (!o.isTurn && (card.cost === 'action' || card.cost === 'bonus') && !econSpent) { markDis = ' disabled'; }
    const markBtn = econSpent
      ? '<button type="button" class="hand-btn" data-act="undo">Undo: not used</button>'
      : '<button type="button" class="hand-btn is-primary" data-act="mark"' + markDis + '>' + h(markLabel) + '</button>';
    const costNote = card.resId && card.resCost && !/\bof\b/.test(card.foot || '') ? ' · ' + card.resCost + ' ' + shortRes(card.resName).toLowerCase() : '';
    p.setAttribute('aria-label', card.name);
    p.innerHTML =
      '<button type="button" class="hand-pop-x" data-act="close" aria-label="Close">' + svg('x') + '</button>' +
      '<div class="hand-pop-head"><span class="hand-pop-ic card-' + card.cost + '">' + card.icon + '</span><div><h3>' + h(card.name) + '</h3>' +
      '<div class="hand-pop-meta"><span class="hand-cost-' + card.cost + '">' + (many ? h(char.name) + ' · ' : '') + h(card.costLabel) + '</span>' + h(costNote) + (card.foot ? ' · ' + h(card.foot) : '') + '</div></div></div>' +
      '<div class="hand-pop-add"><span class="hand-pop-k">What to add</span>' + card.add + '</div>' + chipRow +
      '<p class="hand-pop-what">' + card.what + ' <span class="hand-pop-help">' + h(HELP[card.cost] || '') + (!o.isTurn && card.cost !== 'reaction' && card.cost !== 'free' ? ' Wait for your turn to use this.' : '') + '</span></p>' +
      '<div class="hand-pop-acts">' + slotRow +
      (card.area ? '<button type="button" class="hand-btn" data-act="area">' + svg({ cone: 'cone', circle: 'burst', cube: 'cube', line: 'line' }[card.area.shape]) + 'Place the ' + h(card.area.shape === 'circle' ? 'area' : card.area.shape) + '</button>' : '') +
      markBtn + '</div>';
    if (focusAct) { const f = p.querySelector('[data-act="' + focusAct + '"]:not([disabled])'); f && f.focus(); }
  }
  function openMore(el, btn) {
    lastFocus = btn;
    popFor = { el, mode: 'more', charId: el._hand.opts.char.id };
    const p = ensurePop();
    p.classList.add('is-more');
    fillMore(el);
    p.hidden = false;
    anchor(el, btn);
    markOpen(el);
    const f = p.querySelector('[data-pick]'); f && f.focus();
  }
  function fillMore(el) {
    const st = el._hand, p = ensurePop(), o = st.opts;
    const groups = ['action', 'bonus', 'reaction', 'free'].map(k => [k, st.rest.filter(x => x.cost === k)]).filter(g => g[1].length);
    p.setAttribute('aria-label', 'More cards');
    p.innerHTML = '<button type="button" class="hand-pop-x" data-act="close" aria-label="Close">' + svg('x') + '</button><div class="hand-pop-head"><span class="hand-pop-ic">' + svg('more') + '</span><div><h3>More cards</h3><div class="hand-pop-meta">Pick one to see what to roll</div></div></div>' +
      '<div class="hand-more-list">' + groups.map(([k, arr]) => '<div class="hand-more-group"><div class="hand-more-h hand-cost-' + k + '">' + (k === 'free' ? 'No cost' : COST_LABEL[k] + (k === 'bonus' ? ' actions' : k === 'action' ? 's' : 's')) + '</div>' +
        arr.map(x => { const s = cardState(o.char, st.c, x, o.used, !!o.isTurn); x = view(x, o.char.id);
          return '<button type="button" class="hand-more-row card-' + x.cost + (s.spent ? ' is-spent' : '') + (s.wait ? ' is-wait' : '') + '" data-pick="' + h(x.id) + '"><span class="hand-more-ic">' + x.icon + '</span><span class="hand-more-n">' + h(x.name) + '<small>' + h(x.costLabel) + (s.spent ? ' · ' + h(s.stamp) : '') + '</small></span><span class="hand-more-r">' + h(x.roll) + '</span></button>'; }).join('') + '</div>').join('') + '</div>' +
      '';
  }
  function closePop(restore) {
    if (pop) pop.hidden = true;
    const el = popFor && popFor.el;
    popFor = null;
    if (el) el.querySelectorAll('.hand-card.is-open').forEach(b => b.classList.remove('is-open'));
    if (restore !== false && lastFocus && document.body.contains(lastFocus)) lastFocus.focus();
    lastFocus = null;
  }

  function onPopClick(e) {
    const pick = e.target.closest('[data-pick]');
    if (pick && popFor) { const el = popFor.el, keep = lastFocus; popFor = { el, cardId: pick.getAttribute('data-pick'), mode: 'card', charId: popFor.charId }; pop.classList.remove('is-more'); fillCard(el, popFor.cardId, false); lastFocus = keep; anchor(el, el.querySelector('[data-more]')); const f = pop.querySelector('[data-act="mark"]:not([disabled])') || pop.querySelector('[data-act]'); f && f.focus(); return; }
    const b = e.target.closest('[data-act]');
    if (!b || !popFor) return;
    const act = b.getAttribute('data-act'), el = popFor.el, st = el._hand, o = st.opts;
    const card = st.cards.find(x => x.id === popFor.cardId);
    if (act === 'close') return closePop();
    if (act === 'chip') {
      const cid = b.getAttribute('data-chip'), cs = chipStore[o.char.id] || (chipStore[o.char.id] = { turn: turnKey(o.isTurn), on: {} });
      const set = cs.on[card.id] || (cs.on[card.id] = new Set());
      if (set.has(cid)) set.delete(cid); else set.add(cid);
      render(el, o);   // card face and popover both pick up the new numbers
      const f = pop.querySelector('[data-act="chip"][data-chip="' + CSS.escape(cid) + '"]'); f && f.focus();
      return;
    }
    if (act === 'longreset') {
      // concentration broke (or they gave up): the spell fails and the slot is not used up
      const lk = o.char.id + '|' + card.id, ls = longStore[lk], ch = o.char;
      if (ls && ls.slot && ch.usedSlots && ch.usedSlots[ls.slot]) { ch.usedSlots[ls.slot] = Math.max(0, ch.usedSlots[ls.slot] - 1); persist(ch); }
      delete longStore[lk];
      Object.keys(spentLog).forEach(k => { if (spentLog[k].longKey === lk) delete spentLog[k]; });
      render(el, o); const f = pop.querySelector('[data-act="mark"]:not([disabled])'); f && f.focus(); return; }
    if (act === 'slot') { st.slotPick = +b.getAttribute('data-lv'); fillCard(el, card.id, true); const f = pop.querySelector('[data-act="slot"][data-lv="' + st.slotPick + '"]'); f && f.focus(); return; }
    if (act === 'area') { closePop(); if (o.onPlaceArea) o.onPlaceArea(card); else if (window.MapView && MapView.placeArea) MapView.placeArea({ shape: card.area.shape, sizeFt: card.area.sizeFt }); return; }
    if (act === 'mark') return markUsed(el, card);
    if (act === 'undo') return undoUsed(el, card);
  }

  // Spend: the economy (via onMarkUsed), a spell slot and/or a class resource, then save()
  const spentLog = {}; // charId|cost -> what this laptop spent with it, so Undo can give it back
  function persist(char) {
    try { if (typeof save === 'function') save(); } catch (e) { console.warn('Hand: save failed', e); }
    try { if (typeof refreshSheets === 'function') refreshSheets(); } catch (e) { /* sheet not on screen */ }
  }
  function markUsed(el, card) {
    const st = el._hand, o = st.opts, char = o.char, c = st.c, rec = {};
    let changed = false;
    const lk = char.id + '|' + card.id, lWas = card.long ? longStore[lk] : undefined, lDone = lWas ? lWas.n : 0;
    if ((card.slotLevel || card.smite) && !lDone) {
      const lv = st.slotPick || (slotFor(c, card.slotLevel || 1) || {}).level;
      if (lv) { char.usedSlots = char.usedSlots || {}; char.usedSlots[lv] = (char.usedSlots[lv] || 0) + 1; rec.slot = lv; changed = true; }
    }
    if (card.long) {   // one more turn of casting; after the 10th the spell is done and the card starts fresh
      rec.longKey = lk; rec.longWas = lWas;
      if (lDone + 1 >= LONG_TURNS) delete longStore[lk]; else longStore[lk] = { n: lDone + 1, slot: lWas ? lWas.slot : rec.slot };
    }
    if (card.resId && card.resCost > 0) {
      char.resUsed = char.resUsed || {};
      char.resUsed[card.resId] = Math.min(card.resMax, (char.resUsed[card.resId] || 0) + card.resCost);
      rec.res = card.resId; rec.n = card.resCost; changed = true;
    }
    if (changed) persist(char);
    const patch = {};
    if (card.surge) {
      // Action Surge gives the action back
      if ((o.used || DEF_USED).action) { patch.action = false; if (o.onUndo) o.onUndo('action'); else if (window.Session && Session.setUsed) Session.setUsed(char.id, { action: false }); }
    } else if (!card.noEconomy) {
      spentLog[char.id + '|' + card.cost] = rec;
      patch[card.cost] = true;
      if (o.onMarkUsed) o.onMarkUsed(card.cost, card);
    }
    closePop(false);
    render(el, Object.assign({}, o, { used: Object.assign({}, o.used || DEF_USED, patch) }));
    const b = el.querySelector('[data-card="' + CSS.escape(card.id) + '"]') || el.querySelector('[data-more]'); b && b.focus();
  }
  function undoUsed(el, card) {
    const st = el._hand, o = st.opts, char = o.char, key = char.id + '|' + card.cost, rec = spentLog[key];
    if (rec) {
      if (rec.slot && char.usedSlots && char.usedSlots[rec.slot]) char.usedSlots[rec.slot] = Math.max(0, char.usedSlots[rec.slot] - 1);
      if (rec.res && char.resUsed && char.resUsed[rec.res]) { char.resUsed[rec.res] = Math.max(0, char.resUsed[rec.res] - rec.n); if (!char.resUsed[rec.res]) delete char.resUsed[rec.res]; }
      if (rec.slot || rec.res) persist(char);
      if (rec.longKey) { if (rec.longWas) longStore[rec.longKey] = rec.longWas; else delete longStore[rec.longKey]; }
      delete spentLog[key];
    }
    if (o.onUndo) o.onUndo(card.cost, card);
    else if (window.Session && Session.setUsed) Session.setUsed(char.id, { [card.cost]: false });
    else if (o.onMarkUsed) o.onMarkUsed(card.cost, card, { undo: true });
    render(el, Object.assign({}, o, { used: Object.assign({}, o.used || DEF_USED, { [card.cost]: false }) }));
    fillCard(el, card.id, false);
    const f = pop.querySelector('[data-act="mark"]:not([disabled])') || pop.querySelector('[data-act]'); f && f.focus();
  }

  document.addEventListener('keydown', e => { if (e.key === 'Escape' && pop && !pop.hidden) { e.stopPropagation(); closePop(); } }, true);
  document.addEventListener('mousedown', e => {
    if (!pop || pop.hidden || !popFor) return;
    if (pop.contains(e.target) || popFor.el.contains(e.target)) return;
    closePop(false);
  });
  let rz = null;
  window.addEventListener('resize', () => {
    clearTimeout(rz);
    rz = setTimeout(() => { views.forEach(el => { if (!el.isConnected) { views.delete(el); return; } if (el._hand && el._hand.opts) render(el, el._hand.opts); }); if (popFor && pop && !pop.hidden) anchor(popFor.el, popFor.el.querySelector('.hand-card.is-open')); }, 120);
  });

  // ---------- side blocks ----------
  function economyHTML(char, used, isTurn) {
    if (!char) return '';
    const c = norm(char), u = used || DEF_USED;
    const many = window.Session && Session.myCharIds && Session.myCharIds().length > 1;
    const cur = window.Session && Session.currentEntry ? Session.currentEntry() : null;
    const head = isTurn ? (many ? h(char.name) + '\'s turn' : 'Your turn') : cur && cur.name ? h(cur.name) + '\'s turn' : 'Waiting';
    const row = (k, label) => {
      const off = u[k], wait = !off && !isTurn && k !== 'reaction';
      const state = off ? 'used' : wait ? 'on your turn' : 'ready';
      return '<div class="hand-res hand-res-' + k + (off ? ' is-used' : '') + (wait ? ' is-wait' : '') + '" title="' + h(HELP[k]) + '"><i aria-hidden="true"></i><span>' + label + '</span><small>' + state + '</small></div>';
    };
    const speed = speedOf(c), moved = Math.max(0, +u.moved || 0), left = Math.max(0, speed - moved);
    const pct = isTurn ? Math.round(left / speed * 100) : 100;
    return '<div class="hand-econ' + (isTurn ? ' is-turn' : '') + '"><h2>' + head + '</h2>' + row('action', 'Action') + row('bonus', 'Bonus action') + row('reaction', 'Reaction') +
      '<div class="hand-move' + (isTurn ? '' : ' is-wait') + '"><span>' + (isTurn ? 'Move · ' + left + ' of ' + speed + ' ft left' : 'Move · ' + speed + ' ft on your turn') + '</span>' +
      '<div class="hand-move-bar" role="meter" aria-valuemin="0" aria-valuemax="' + speed + '" aria-valuenow="' + (isTurn ? left : speed) + '" aria-label="Movement left"><i style="width:' + pct + '%"></i></div></div></div>';
  }
  function statsHTML(char) {
    if (!char) return '';
    const c = norm(char), cls = classOf(c), si = spellInfo(c), ac = acOf(c);
    const bits = [(cls ? cls.name : h(char.class || '')) + ' ' + c.level, 'AC ' + ac];
    if (si) bits.push('DC ' + si.dc);
    let html = '<div class="hand-stats"><h3>' + h(char.name || 'Unnamed') + '</h3><div class="hand-stats-sub">' + bits.join(' · ') + '</div>';
    const slots = slotsOf(c);
    const rows = [];
    slots.forEach((t, i) => {
      if (!t) return;
      const lv = i + 1, left = Math.max(0, t - ((c.usedSlots || {})[lv] || 0));
      rows.push('<div class="hand-slots" aria-label="' + ord(lv) + '-level slots: ' + left + ' of ' + t + ' left"><span>' + ord(lv) + '</span>' +
        Array.from({ length: t }, (_, j) => '<i class="hand-gem' + (j < left ? ' is-full' : '') + '"></i>').join('') + '</div>');
    });
    html += rows.join('');
    const res = resources(c).filter(r => r.id !== 'divine-sense').slice(0, 3);
    if (res.length) html += '<div class="hand-stats-res">' + res.map(r => shortRes(r.name) + ' ' + resLeftOf(c, r) + ' of ' + r.max).join('<br>') + '</div>';
    if (c.class === 'rogue') html += '<div class="hand-stats-res">Sneak Attack ' + sneakDice(c) + ', once a turn</div>';
    if (!slots.some(Boolean) && !res.length && c.class !== 'rogue') html += '<div class="hand-stats-res">Speed ' + speedOf(c) + ' ft</div>';
    if (c.concentration) { const sp = LIST('SPELLS').find(s => s.id === c.concentration); if (sp) html += '<div class="hand-stats-res">Concentrating: ' + h(sp.name) + '</div>'; }
    return html + '</div>';
  }

  window.Hand = { build, render, economyHTML, statsHTML, close: () => closePop(false), help: HELP };
})();
