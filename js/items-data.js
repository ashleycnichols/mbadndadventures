// ============================================================
// ITEM CATALOGUE (the engine, bag and dialogs are in js/items.js)
// window.ITEMS = [{ id, name, kind, rarity?, attune, requires?, desc, weight?, stack?, mundane?, effects, use? }]
//   kind: weapon | armor | shield | ring | wondrous | wand | rod | staff | potion | scroll | ammo | gear | treasure | strahd
//   attune: true when it needs attunement (3 at a time). requires: { class:[ids] } or { caster:true }
//   stack: true when several are kept as one line with a quantity (potions, arrows, rations...)
//   mundane: true for ordinary gear (not magic)
//   desc: one line in our own words
//   effects (all optional, read by js/items.js):
//     ac:+N  saves:+N (every save)  setStat:{str:19} (unless higher)  statPlus:{dex:2} (max 20)
//     weapon:{ bonus, base?, chooseBase?, bases?, extraDamage?:'1d6 cold', extraIf?:{label,dmg,small?}, finesse?, damageType? }
//     armor:{ bonus, base?, chooseBase?, types? }   shield:{ bonus }
//     acIfNoArmorNoShield:+N   acBaseNoArmor:15 (AC 15 + DEX with no armour)
//     spellAttack:+N  spellDC:+N   speed:+N  speedMin:N  fly:'equal'
//     note:'...'   card:{ cost, name?, roll, foot?, add, what?, icon?, area? }   a combat card while equipped
//   use (things you spend): { cost:'action'|'bonus'|'free'|null, heal?:'2d4+2', text, scroll?:true, ammo?:true }
// ============================================================
(function () {
  const SWORDS = ['shortsword', 'longsword', 'greatsword', 'scimitar', 'rapier'];
  const RAR = { 1: 'uncommon', 2: 'rare', 3: 'very rare' };
  const out = [];
  const add = o => out.push(Object.assign({ attune: false, effects: {} }, o));

  // ---- Ordinary weapons, armour and shield (from js/data.js) ----
  const WW = { club: 2, dagger: 1, greatclub: 10, handaxe: 2, javelin: 2, 'light-hammer': 2, mace: 4, quarterstaff: 4, sickle: 2, spear: 3, 'light-crossbow': 5, dart: 0.25, shortbow: 2, sling: 0,
    battleaxe: 4, flail: 2, glaive: 6, greataxe: 7, greatsword: 6, halberd: 6, lance: 6, longsword: 3, maul: 10, morningstar: 4, pike: 18, rapier: 2, scimitar: 3, shortsword: 2, trident: 4,
    'war-pick': 2, warhammer: 2, whip: 3, blowgun: 1, 'hand-crossbow': 3, 'heavy-crossbow': 18, longbow: 2 };
  const AW = { padded: 8, leather: 10, 'studded-leather': 13, hide: 12, 'chain-shirt': 20, 'scale-mail': 45, breastplate: 20, 'half-plate': 40, 'ring-mail': 40, 'chain-mail': 55, splint: 60, plate: 65 };
  (typeof WEAPONS !== 'undefined' ? WEAPONS : []).forEach(w => add({ id: 'w-' + w.id, name: w.name, kind: 'weapon', mundane: true, weight: WW[w.id], stack: w.id === 'dart',
    desc: w.weight + ' weapon, ' + w.dmg + ' ' + String(w.type).toLowerCase() + (w.finesse ? ', finesse' : '') + '.', effects: { weapon: { bonus: 0, base: w.id } } }));
  (typeof ARMOR !== 'undefined' ? ARMOR : []).forEach(a => add({ id: 'a-' + a.id, name: a.name + (/mail|plate|splint|shirt|breastplate/i.test(a.name) ? '' : ' armour'), kind: 'armor', mundane: true, weight: AW[a.id],
    desc: a.type[0].toUpperCase() + a.type.slice(1) + ' armour, AC ' + a.ac + (a.type === 'light' ? ' + DEX' : a.type === 'medium' ? ' + DEX (max 2)' : '') + '.', effects: { armor: { bonus: 0, base: a.id } } }));
  add({ id: 'shield', name: 'Shield', kind: 'shield', mundane: true, weight: 6, desc: 'Wood or metal, carried in one hand: +2 AC.', effects: { shield: { bonus: 0 } } });

  // ---- Magic weapons, armour and shields +1 / +2 / +3 ----
  [1, 2, 3].forEach(n => {
    add({ id: 'weapon-' + n, name: '+' + n + ' weapon', kind: 'weapon', rarity: RAR[n], desc: 'A magic weapon: +' + n + ' to attack and damage rolls.', effects: { weapon: { bonus: n, chooseBase: true } } });
    add({ id: 'armor-' + n, name: '+' + n + ' armour', kind: 'armor', rarity: { 1: 'rare', 2: 'very rare', 3: 'legendary' }[n], desc: 'Enchanted armour that adds +' + n + ' to your AC.', effects: { armor: { bonus: n, chooseBase: true } } });
    add({ id: 'shield-' + n, name: '+' + n + ' shield', kind: 'shield', rarity: RAR[n], weight: 6, desc: 'A magic shield: +' + n + ' AC on top of the usual +2.', effects: { shield: { bonus: n } } });
  });
  add({ id: 'adamantine-armor', name: 'Adamantine armour', kind: 'armor', rarity: 'uncommon', desc: 'Armour laced with adamantine. A critical hit on you counts as a normal hit.',
    effects: { armor: { bonus: 0, chooseBase: true, types: ['medium', 'heavy'] }, note: 'Critical hits against you become normal hits.' } });
  add({ id: 'mithral-armor', name: 'Mithral armour', kind: 'armor', rarity: 'uncommon', desc: 'Light, flexible mithral: no Strength minimum and no Stealth disadvantage.',
    effects: { armor: { bonus: 0, chooseBase: true, types: ['medium', 'heavy'], mithral: true }, note: 'No Strength requirement and no disadvantage on Stealth.' } });

  // ---- Protection ----
  add({ id: 'ring-of-protection', name: 'Ring of Protection', kind: 'ring', rarity: 'rare', attune: true, desc: 'A plain band that turns blows aside: +1 AC and +1 to every saving throw.', effects: { ac: 1, saves: 1 } });
  add({ id: 'cloak-of-protection', name: 'Cloak of Protection', kind: 'wondrous', rarity: 'uncommon', attune: true, weight: 1, desc: 'A warded cloak: +1 AC and +1 to every saving throw.', effects: { ac: 1, saves: 1 } });
  add({ id: 'bracers-of-defense', name: 'Bracers of Defense', kind: 'wondrous', rarity: 'rare', attune: true, weight: 1, desc: '+2 AC, but only while you wear no armour and carry no shield.', effects: { acIfNoArmorNoShield: 2 } });

  // ---- Ability scores ----
  add({ id: 'gauntlets-of-ogre-power', name: 'Gauntlets of Ogre Power', kind: 'wondrous', rarity: 'uncommon', attune: true, weight: 2, desc: 'Your Strength becomes 19 while you wear them (no effect if it is already higher).', effects: { setStat: { str: 19 } } });
  add({ id: 'headband-of-intellect', name: 'Headband of Intellect', kind: 'wondrous', rarity: 'uncommon', attune: true, desc: 'Your Intelligence becomes 19 while you wear it (no effect if it is already higher).', effects: { setStat: { int: 19 } } });
  add({ id: 'amulet-of-health', name: 'Amulet of Health', kind: 'wondrous', rarity: 'rare', attune: true, desc: 'Your Constitution becomes 19 while you wear it (no effect if it is already higher).', effects: { setStat: { con: 19 } } });
  [['hill', 21, 'rare'], ['stone', 23, 'very rare'], ['frost', 23, 'very rare'], ['fire', 25, 'very rare'], ['cloud', 27, 'legendary'], ['storm', 29, 'legendary']].forEach(([g, s, r]) => {
    add({ id: 'belt-of-' + g + '-giant-strength', name: 'Belt of ' + g[0].toUpperCase() + g.slice(1) + ' Giant Strength', kind: 'wondrous', rarity: r, attune: true, weight: 1,
      desc: 'Your Strength becomes ' + s + ' while you wear it (no effect if it is already higher).', effects: { setStat: { str: s } } });
  });
  [['agility', 'dex', 'Dexterity'], ['fortitude', 'con', 'Constitution'], ['insight', 'wis', 'Wisdom'], ['intellect', 'int', 'Intelligence'], ['leadership', 'cha', 'Charisma'], ['strength', 'str', 'Strength']].forEach(([k, ab, nm]) => {
    add({ id: 'ioun-stone-' + k, name: 'Ioun Stone (' + k[0].toUpperCase() + k.slice(1) + ')', kind: 'wondrous', rarity: 'very rare', attune: true,
      desc: 'A stone that orbits your head: +2 ' + nm + ', to a maximum of 20.', effects: { statPlus: { [ab]: 2 } } });
  });
  add({ id: 'ioun-stone-protection', name: 'Ioun Stone (Protection)', kind: 'wondrous', rarity: 'rare', attune: true, desc: 'A dusty rose stone circling your head: +1 AC.', effects: { ac: 1 } });
  add({ id: 'periapt-of-wound-closure', name: 'Periapt of Wound Closure', kind: 'wondrous', rarity: 'uncommon', attune: true, desc: 'You stabilise by yourself when dying, and hit dice heal you twice as much.',
    effects: { note: 'When you are dying you stabilise at the start of your turn. Hit dice you spend restore double the hit points.' } });

  // ---- Movement ----
  add({ id: 'boots-of-speed', name: 'Boots of Speed', kind: 'wondrous', rarity: 'rare', attune: true, weight: 1, desc: 'Click the heels: double walking speed for up to 10 minutes a day.',
    effects: { note: 'Bonus action: double your walking speed for up to 10 minutes a day. Opportunity attacks against you have disadvantage while it lasts.',
      card: { cost: 'bonus', name: 'Boots of Speed', roll: 'Double your speed', foot: 'Up to 10 minutes a day', icon: 'boot',
        add: 'Click your heels: your walking speed <b>doubles</b> and opportunity attacks against you have <b>disadvantage</b>. Click again to stop.', what: 'Magic boots. The 10 minutes can be split up; they come back after a long rest.' } } });
  add({ id: 'boots-of-elvenkind', name: 'Boots of Elvenkind', kind: 'wondrous', rarity: 'uncommon', weight: 1, desc: 'Soft boots that make no sound: advantage on Stealth to move quietly.',
    effects: { note: 'Your steps make no sound: advantage on Stealth checks that rely on moving silently.' } });
  add({ id: 'boots-of-striding-and-springing', name: 'Boots of Striding and Springing', kind: 'wondrous', rarity: 'uncommon', attune: true, weight: 1, desc: 'Walking speed at least 30 ft whatever you carry, and you jump three times as far.',
    effects: { speedMin: 30, note: 'Your walking speed is at least 30 ft and is not slowed by weight or armour. You jump three times the normal distance.' } });
  add({ id: 'winged-boots', name: 'Winged Boots', kind: 'wondrous', rarity: 'uncommon', attune: true, weight: 1, desc: 'Fly at your walking speed, up to 4 hours a day.',
    effects: { fly: 'equal', note: 'Fly speed equal to your walking speed, for up to 4 hours a day.' } });

  // ---- Spellcasting focuses ----
  [1, 2, 3].forEach(n => {
    add({ id: 'wand-of-the-war-mage-' + n, name: 'Wand of the War Mage +' + n, kind: 'wand', rarity: RAR[n], attune: true, requires: { caster: true }, weight: 1,
      desc: 'A battle wand: +' + n + ' to spell attack rolls.', effects: { spellAttack: n, note: 'Your spell attacks ignore half cover.' } });
    add({ id: 'rod-of-the-pact-keeper-' + n, name: 'Rod of the Pact Keeper +' + n, kind: 'rod', rarity: RAR[n], attune: true, requires: { class: ['warlock'] }, weight: 2,
      desc: 'A warlock\'s rod: +' + n + ' to spell attacks and spell save DC; once a day it gives back a pact slot.',
      effects: { spellAttack: n, spellDC: n, note: 'Once per long rest, as an action, regain one warlock spell slot.',
        card: { cost: 'action', name: 'Rod: regain a slot', roll: 'Get one pact slot back', foot: 'Once per long rest', icon: 'staff',
          add: 'Hold the rod and use your action: <b>one</b> spent warlock spell slot comes back. Tick it back on your sheet.', what: 'Rod of the Pact Keeper. Once per long rest.' } } });
    add({ id: 'amulet-of-the-devout-' + n, name: 'Amulet of the Devout +' + n, kind: 'wondrous', rarity: RAR[n], attune: true, requires: { class: ['cleric', 'paladin'] },
      desc: 'A holy symbol: +' + n + ' to spell attacks and spell save DC, and one free Channel Divinity a day.',
      effects: { spellAttack: n, spellDC: n, note: 'Once per long rest you can use Channel Divinity without spending a use.' } });
    add({ id: 'arcane-grimoire-' + n, name: 'Arcane Grimoire +' + n, kind: 'wondrous', rarity: RAR[n], attune: true, requires: { class: ['wizard'] }, weight: 3,
      desc: 'A wizard\'s spellbook: +' + n + ' to spell attacks and spell save DC.', effects: { spellAttack: n, spellDC: n, note: 'Once per long rest, Arcane Recovery gets back one more slot level than usual.' } });
  });
  add({ id: 'staff-of-power', name: 'Staff of Power', kind: 'staff', rarity: 'very rare', attune: true, requires: { class: ['sorcerer', 'warlock', 'wizard'] }, weight: 4,
    desc: 'A +2 quarterstaff that also gives +2 AC, saves and spell attacks, and holds charged spells.',
    effects: { weapon: { bonus: 2, base: 'quarterstaff' }, ac: 2, saves: 2, spellAttack: 2, note: 'Holds 20 charges for spells (ask the DM for the list). On a hit you can spend 1 charge for 1d6 extra force damage.' } });
  add({ id: 'staff-of-striking', name: 'Staff of Striking', kind: 'staff', rarity: 'very rare', attune: true, weight: 4, desc: 'A +3 quarterstaff that can spend charges for extra force damage.',
    effects: { weapon: { bonus: 3, base: 'quarterstaff', extraIf: { label: 'Spend charges', dmg: '1d6 force per charge', small: 'up to 3' } }, note: '10 charges, some come back each dawn. On a hit, spend up to 3 for 1d6 force damage each.' } });
  add({ id: 'robe-of-the-archmagi', name: 'Robe of the Archmagi', kind: 'wondrous', rarity: 'legendary', attune: true, requires: { class: ['sorcerer', 'warlock', 'wizard'] }, weight: 1,
    desc: 'With no armour your AC is 15 + DEX; +2 to spell attacks and spell save DC.', effects: { acBaseNoArmor: 15, spellAttack: 2, spellDC: 2, note: 'Advantage on saving throws against spells and magical effects.' } });

  // ---- Famous weapons ----
  add({ id: 'sun-blade', name: 'Sun Blade', kind: 'weapon', rarity: 'rare', attune: true, weight: 3, desc: 'A hilt that grows a blade of sunlight: +2 longsword, finesse, radiant damage.',
    effects: { weapon: { bonus: 2, base: 'longsword', finesse: true, damageType: 'Radiant', extraIf: { label: 'Against undead +1d8', dmg: '1d8 radiant' } },
      note: 'The blade sheds bright sunlight for 15 ft. Undead take 1d8 extra radiant damage from it.',
      card: { cost: 'bonus', name: 'Sun Blade: light it', roll: 'Blade of sunlight', foot: 'Bonus action', icon: 'sun',
        add: 'Use a bonus action to make the blade of light appear or vanish. It sheds <b>bright sunlight</b> for 15 ft.', what: 'Sunlight hurts vampire spawn and many undead in Barovia.' } } });
  add({ id: 'flame-tongue', name: 'Flame Tongue', kind: 'weapon', rarity: 'rare', attune: true, desc: 'Speak the word and the blade bursts into flame: 2d6 extra fire damage.',
    effects: { weapon: { bonus: 0, chooseBase: true, bases: SWORDS, extraIf: { label: 'Ignited +2d6 fire', dmg: '2d6 fire', small: 'while it burns' } },
      card: { cost: 'bonus', name: 'Flame Tongue: ignite', roll: '+2d6 fire on hits', foot: 'Bonus action', icon: 'flame',
        add: 'Use a bonus action to set the blade alight (or put it out). While it burns, each hit deals <b>2d6</b> extra fire damage: tap "Ignited" on the weapon card.', what: 'The flames also shed light for 40 ft.' } } });
  add({ id: 'frost-brand', name: 'Frost Brand', kind: 'weapon', rarity: 'very rare', attune: true, desc: 'An icy blade: 1d6 extra cold damage on every hit, and resistance to fire.',
    effects: { weapon: { bonus: 0, chooseBase: true, bases: SWORDS, extraDamage: '1d6 cold' }, note: 'You resist fire damage. Once an hour it can put out nearby flames.' } });
  add({ id: 'javelin-of-lightning', name: 'Javelin of Lightning', kind: 'weapon', rarity: 'uncommon', weight: 2, desc: 'Throw it and it becomes a bolt of lightning, once a day.',
    effects: { weapon: { bonus: 0, base: 'javelin' },
      card: { cost: 'action', name: 'Javelin of Lightning', roll: 'DC 13 Dex · 4d6 lightning', foot: '120 ft line · once a day', icon: 'bolt', area: { shape: 'line', sizeFt: 120 },
        add: 'Throw it at a target up to 120 ft away: it turns into a bolt of lightning. Everyone in the 5 ft wide line between you makes a <b>Dexterity save DC 13</b>: <b>4d6</b> lightning, half on a success. Make a normal attack against the target: on a hit it takes the javelin damage <b>plus 4d6</b> lightning.',
        what: 'Once used, it is a plain javelin until the next dawn.' } } });
  add({ id: 'holy-avenger', name: 'Holy Avenger', kind: 'weapon', rarity: 'legendary', attune: true, requires: { class: ['paladin'] }, desc: 'A paladin\'s +3 sword that burns fiends and undead and shields allies from spells.',
    effects: { weapon: { bonus: 3, chooseBase: true, bases: SWORDS, extraIf: { label: 'Fiend or undead +2d10', dmg: '2d10 radiant' } },
      note: 'While it is drawn, you and allies within 10 ft have advantage on saves against spells and magical effects (30 ft from paladin level 17).' } });
  add({ id: 'vorpal-sword', name: 'Vorpal Sword', kind: 'weapon', rarity: 'legendary', attune: true, desc: 'A +3 slashing blade that can cut off a head on a natural 20.',
    effects: { weapon: { bonus: 3, chooseBase: true, bases: ['longsword', 'greatsword', 'scimitar'] }, note: 'On a natural 20 against a creature with a head, you cut it off (the DM says what that means). It ignores slashing resistance.' } });

  // ---- Potions and scrolls ----
  [['potion-of-healing', 'Potion of Healing', '2d4+2', 'common'], ['potion-of-greater-healing', 'Potion of Greater Healing', '4d4+4', 'uncommon'],
   ['potion-of-superior-healing', 'Potion of Superior Healing', '8d4+8', 'rare'], ['potion-of-supreme-healing', 'Potion of Supreme Healing', '10d4+20', 'very rare']].forEach(([id, name, heal, r]) => {
    add({ id, name, kind: 'potion', rarity: r, stack: true, weight: 0.5, desc: 'A red, shimmering drink. You regain ' + heal + ' hit points.',
      use: { cost: 'action', heal, text: 'Drink it, or pour it into a friend: roll ' + heal + ' and regain that many hit points.' },
      effects: { consumable: true, heal } });
  });
  add({ id: 'spell-scroll', name: 'Spell scroll', kind: 'scroll', rarity: 'varies', stack: true, desc: 'A spell written out once. Read it to cast it; the scroll crumbles.', chooseSpell: true,
    use: { scroll: true, text: 'Read it to cast the spell without using a slot. If the spell is on your class list but above the level you can cast, make a spellcasting ability check (DC 10 + spell level) first.' } });

  // ---- Ammunition ----
  [['arrows', 'Arrows', ['shortbow', 'longbow']], ['crossbow-bolts', 'Crossbow bolts', ['light-crossbow', 'hand-crossbow', 'heavy-crossbow']],
   ['sling-bullets', 'Sling bullets', ['sling']], ['blowgun-needles', 'Blowgun needles', ['blowgun']]].forEach(([id, name, ws]) => {
    add({ id, name, kind: 'ammo', mundane: true, stack: true, weight: id === 'sling-bullets' ? 0.075 : 0.05, ammoFor: ws, desc: 'Ammunition for ' + ws.map(x => x.replace(/-/g, ' ')).join(', ') + '. Half can be found again after a fight.',
      use: { cost: 'free', ammo: true, text: 'One is used up with each shot.' } });
  });

  // ---- Adventuring gear ----
  const G = (id, name, weight, desc, extra) => add(Object.assign({ id, name, kind: 'gear', mundane: true, weight, desc }, extra || {}));
  const C = (id, name, weight, desc, use, extra) => G(id, name, weight, desc, Object.assign({ stack: true, use }, extra || {}));
  C('healing-kit', 'Healing kit (uses)', 0.3, 'Bandages and salves. Spend a use to stabilise a dying creature, no roll needed.', { cost: 'action', text: 'Use your action and one use to stabilise a creature at 0 hit points. No Medicine check needed.' });
  C('rations', 'Rations (days)', 2, 'Dried food for one day of travel.', { cost: null, text: 'Eat one day\'s food.' });
  C('torch', 'Torch', 1, 'Burns for an hour: bright light 20 ft, dim light 20 ft more.', { cost: 'action', text: 'Light it: bright light 20 ft and dim light 20 ft more, for an hour.' });
  C('oil-flask', 'Oil (flask)', 1, 'Throw it to soak a creature or pour it on the ground; fire makes it burn for 5 fire damage.', { cost: 'action', text: 'Throw it (20 ft) or pour it in a 5 ft square. Lit, it deals 5 fire damage.' });
  C('holy-water', 'Holy water (flask)', 1, 'Thrown at a fiend or undead: 2d6 radiant damage.', { cost: 'action', text: 'Throw it (20 ft, ranged attack): a fiend or undead hit takes 2d6 radiant damage.' });
  C('alchemists-fire', 'Alchemist\'s fire (flask)', 1, 'A sticky liquid that bursts into flame: 1d4 fire each turn until put out.', { cost: 'action', text: 'Throw it (20 ft, ranged attack): the target takes 1d4 fire at the start of each of its turns until it puts it out.' });
  C('acid-vial', 'Acid (vial)', 1, 'Splash it on a creature: 2d6 acid damage.', { cost: 'action', text: 'Throw it (20 ft, ranged attack): 2d6 acid damage on a hit.' });
  C('antitoxin', 'Antitoxin (vial)', 0, 'Advantage on saves against poison for an hour.', { cost: 'action', text: 'Drink it: advantage on saving throws against poison for 1 hour.' });
  C('caltrops', 'Caltrops (bags)', 2, 'Spiked bits scattered over a 5 ft square that hurt and slow anyone walking in.', { cost: 'action', text: 'Spread them over a 5 ft square. A creature that walks in makes a DC 15 Dex save or takes 1 piercing and slows down.' });
  C('ball-bearings', 'Ball bearings (bags)', 2, 'Spill them over a 10 ft square to make creatures fall.', { cost: 'action', text: 'Spill them over a 10 ft square. A creature moving across makes a DC 10 Dex save or falls prone.' });
  C('garlic', 'Garlic (bulbs)', 0, 'A favourite in Barovia: some vampires can\'t stand it.', { cost: null, text: 'Hold it up or wear it. Ask the DM what it does here.' });
  C('wooden-stake', 'Wooden stake', 0.5, 'A sharpened stake, for a vampire\'s heart.', { cost: null, text: 'Drive it into a helpless vampire\'s heart. Ask the DM.' });
  C('piton', 'Pitons', 0.25, 'Iron spikes to hammer into rock or wood.', { cost: null, text: 'Hammer one in to anchor a rope.' });
  C('chalk', 'Chalk (pieces)', 0, 'Mark walls and floors.', { cost: null, text: 'Mark a wall or floor.' });
  C('candle', 'Candle', 0, 'Burns for an hour: bright light 5 ft.', { cost: null, text: 'Light it for an hour of small light.' });
  ['Explorer\'s pack|59|Backpack, bedroll, mess kit, tinderbox, 10 torches, 10 days of rations, waterskin, 50 ft of rope.',
   'Dungeoneer\'s pack|61|Backpack, crowbar, hammer, 10 pitons, 10 torches, tinderbox, 10 days of rations, waterskin, 50 ft of rope.',
   'Burglar\'s pack|44|Backpack, ball bearings, string, bell, candles, crowbar, hammer, pitons, hooded lantern, oil, rations, tinderbox, waterskin, rope.',
   'Priest\'s pack|24|Backpack, blanket, candles, tinderbox, alms box, incense, censer, vestments, rations, waterskin.',
   'Scholar\'s pack|10|Backpack, book of lore, ink, pen, parchment, a little bag of sand, a small knife.',
   'Diplomat\'s pack|36|Chest, map cases, fine clothes, ink, pen, lamp, oil, paper, perfume, sealing wax, soap.',
   'Entertainer\'s pack|38|Backpack, bedroll, two costumes, candles, rations, waterskin, disguise kit.'].forEach(s => {
    const [n, w, d] = s.split('|'); G(n.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-'), n, +w, d);
  });
  G('backpack', 'Backpack', 5, 'Holds about 30 lb of gear.');
  G('bedroll', 'Bedroll', 7, 'For sleeping outdoors.');
  G('rope-hempen', 'Rope, hempen (50 ft)', 10, 'Strong rope, 50 feet.');
  G('crowbar', 'Crowbar', 5, 'Advantage on Strength checks where leverage helps.');
  G('tinderbox', 'Tinderbox', 1, 'Flint and steel to light a fire or a torch.');
  G('waterskin', 'Waterskin', 5, 'Holds 4 pints of water.');
  G('lantern-hooded', 'Hooded lantern', 2, 'Bright light 30 ft for 6 hours on a flask of oil.');
  G('mirror-steel', 'Steel mirror', 0.5, 'Look around corners, check for vampires\' reflections.');
  G('thieves-tools', 'Thieves\' tools', 1, 'Picks and files for locks and traps.');
  G('herbalism-kit', 'Herbalism kit', 3, 'Herbs and tools to make antitoxin and potions of healing.');
  G('alchemists-supplies', 'Alchemist\'s supplies', 8, 'Tools for making acid, alchemist\'s fire and the like.');
  G('holy-symbol', 'Holy symbol', 1, 'A cleric\'s or paladin\'s focus for spells.');
  G('arcane-focus', 'Arcane focus', 1, 'An orb, rod, staff or wand for casting spells.');
  G('druidic-focus', 'Druidic focus', 1, 'A sprig of mistletoe, a totem or a yew wand.');
  G('component-pouch', 'Component pouch', 2, 'Holds the small material components of your spells.');
  G('spellbook', 'Spellbook', 3, 'A wizard\'s book of spells.');
  G('lute', 'Lute', 2, 'A musical instrument.');
  G('disguise-kit', 'Disguise kit', 3, 'Make-up and props to change how you look.');
  G('quiver', 'Quiver', 1, 'Holds 20 arrows.');

  // ---- Treasure ----
  add({ id: 'gem', name: 'Gem', kind: 'treasure', mundane: true, stack: true, weight: 0, desc: 'A precious stone. Write its value in the note.' });
  add({ id: 'art-object', name: 'Art object', kind: 'treasure', mundane: true, weight: 1, desc: 'A valuable piece: a statuette, a painting, jewellery. Write its value in the note.' });
  add({ id: 'trinket', name: 'Trinket', kind: 'treasure', mundane: true, weight: 0, desc: 'A strange small keepsake.' });
  add({ id: 'bag-of-holding', name: 'Bag of Holding', kind: 'wondrous', rarity: 'uncommon', weight: 15, desc: 'Bigger on the inside: holds 500 lb but always weighs 15 lb.',
    effects: { note: 'Holds up to 500 lb (64 cubic ft) and weighs 15 lb. Never put it inside another extradimensional space.' } });

  // ---- Curse of Strahd (notes; ask the DM for the details) ----
  add({ id: 'sunsword', name: 'Sunsword', kind: 'strahd', rarity: 'legendary', attune: true, weight: 3, desc: 'A sentient sun blade with a will of its own: +2, finesse, radiant, hates undead.',
    effects: { weapon: { bonus: 2, base: 'longsword', finesse: true, damageType: 'Radiant', extraIf: { label: 'Against undead +1d8', dmg: '1d8 radiant' } },
      note: 'A thinking blade that loathes Strahd. The DM plays its personality.',
      card: { cost: 'bonus', name: 'Sunsword: light it', roll: 'Blade of sunlight', foot: 'Bonus action', icon: 'sun',
        add: 'Use a bonus action to make the blade of sunlight appear or vanish. Its light is real sunlight.', what: 'The Sunsword. Vampires fear it.' } } });
  add({ id: 'holy-symbol-of-ravenkind', name: 'Holy Symbol of Ravenkind', kind: 'strahd', rarity: 'legendary', attune: true, requires: { class: ['cleric', 'paladin'] },
    desc: 'A sacred platinum amulet that stores charges of holy light against the undead.', effects: { note: 'Has charges that return at dawn; its powers turn and burn undead. Ask the DM for the uses.' } });
  add({ id: 'icon-of-ravenloft', name: 'Icon of Ravenloft', kind: 'strahd', rarity: 'legendary', attune: true, weight: 10, desc: 'A small holy statuette that wards its bearer against the undead.',
    effects: { note: 'Guards whoever carries it against the undead and can be called on for divine aid. Ask the DM.' } });
  add({ id: 'blood-spear', name: 'Blood Spear', kind: 'strahd', rarity: 'uncommon', attune: true, weight: 3, desc: 'An old warlord\'s spear that feeds on the foes it drops.',
    effects: { weapon: { bonus: 0, base: 'spear' }, note: 'Draws life from the creatures it fells. Ask the DM for its exact powers.' } });
  add({ id: 'gulthias-staff', name: 'Gulthias Staff', kind: 'strahd', rarity: 'rare', attune: true, weight: 4, desc: 'A twisted staff cut from a vampiric tree; it drains life and corrupts.',
    effects: { weapon: { bonus: 0, base: 'quarterstaff' }, note: 'Made from the evil Gulthias Tree. Ask the DM for its powers.' } });
  add({ id: 'saint-markovias-thighbone', name: 'Saint Markovia\'s Thighbone', kind: 'strahd', rarity: 'rare', attune: true, weight: 4, desc: 'A holy relic wielded like a mace, deadly to vampires.',
    effects: { weapon: { bonus: 0, base: 'mace' }, note: 'A saint\'s bone that burns vampires. Ask the DM for its exact powers.' } });

  window.ITEMS = out;
  window.ITEM_KINDS = { weapon: 'Weapons', armor: 'Armour', shield: 'Shields', ring: 'Rings', wondrous: 'Wondrous items', wand: 'Wands', rod: 'Rods', staff: 'Staffs',
    potion: 'Potions', scroll: 'Scrolls', ammo: 'Ammunition', gear: 'Adventuring gear', treasure: 'Treasure', strahd: 'Curse of Strahd' };
})();
