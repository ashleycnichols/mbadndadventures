# Level choices audit (December 2026)

Every class, subclass and race in `js/data.js` / `js/subclass-data.js` that asks the player to pick something, and how the app handles it.

- **Before** = before the choices system (`js/choices.js`, `js/choices-data.js`).
- **Now** = what happens today. "Choices" means a generic picker that unlocks automatically: in the level-up dialog, in the creator's Finish step, and in the catch-up dialog (the "Choose: …" button under the class line on the sheet, or "Make N owed choices" in Class Features).
- Counts are the total picks at that level (2014 PHB tables; Xanathar/Tasha options are marked in their names).

## Classes

### Barbarian
| Feature | Levels | Picks | Before | Now |
|---|---|---|---|---|
| Primal Path | 3 | 1 | Subclass picker | same |
| Totem Warrior totem | 3 (6, 14) | 1 | `subclassOption` (one totem for all three tiers) | same; PHB lets you pick a different animal at 6 and 14 (not modelled) |
| ASI or feat | 4, 8, 12, 16, 19 | 1 each | ASI only | ASI **or a feat** |

### Bard
| Feature | Levels | Picks | Before | Now |
|---|---|---|---|---|
| Expertise | 3, 10 | 2, 4 | Click skills twice (no count) | Choices (`c.expertise`, counted) |
| Magical Secrets | 10, 14, 18 | 2 each | Spell picker opens to all classes (included in spells known) | same |
| College of Lore: Bonus Proficiencies | 3 | 3 skills | Text | Choices (skills are added to the sheet) |
| College of Lore: Additional Magical Secrets | 6 | 2 spells | Picker opened, no extra picks | Choices (granted spells, don't count against known) |
| ASI or feat | 4, 8, 12, 16, 19 | | ASI only | ASI or feat |

### Cleric
| Feature | Levels | Picks | Before | Now |
|---|---|---|---|---|
| Divine Domain | 1 | 1 | Subclass picker | same |
| Knowledge Domain: Blessings of Knowledge | 1 | 2 of Arcana/History/Nature/Religion | Text, click twice | Choices (proficiency + expertise) |
| ASI or feat | standard | | ASI only | ASI or feat |

### Druid
| Feature | Levels | Picks | Before | Now |
|---|---|---|---|---|
| Druid Circle | 2 | 1 | Subclass picker | same |
| Circle of the Land terrain | 2 | 1 | `subclassOption` | same |
| ASI or feat | standard | | ASI only | ASI or feat |

### Fighter
| Feature | Levels | Picks | Before | Now |
|---|---|---|---|---|
| Fighting Style | 1 | 1 | Gear block picker (`c.fightingStyles`) | same field; also in level-up / creator / catch-up |
| Champion: Additional Fighting Style | 10 | 2 total | Gear block | same + Choices |
| Battle Master: Maneuvers | 3, 7, 10, 15 | 3, 5, 7, 9 | Text | Choices (16 PHB maneuvers; reactions/bonus actions become battle cards) |
| Battle Master: Student of War tool | 3 | 1 | Text | Text (tools are not tracked) |
| Rune Knight: Runes | 3, 7, 10, 15 | 2, 3, 4, 5 | Text | Choices (Hill and Storm from 7) |
| Eldritch Knight spells | 3+ | | Spell pickers | same |
| ASI or feat | 4, **6**, 8, 12, **14**, 16, 19 | | Only 4/8/12/16/19 (bug) | All seven, ASI or feat |

### Monk
| Feature | Levels | Picks | Before | Now |
|---|---|---|---|---|
| Monastic Tradition | 3 | 1 | Subclass picker | same |
| Four Elements: Disciplines | 3, 6, 11, 17 | 1, 2, 3, 4 (+ Elemental Attunement free) | Text | Choices (level-gated list) |
| ASI or feat | standard | | ASI only | ASI or feat |

### Paladin
| Feature | Levels | Picks | Before | Now |
|---|---|---|---|---|
| Fighting Style | 2 | 1 | Gear block | same + Choices |
| Sacred Oath | 3 | 1 | Subclass picker | same |
| ASI or feat | standard | | ASI only | ASI or feat |

### Ranger
| Feature | Levels | Picks | Before | Now |
|---|---|---|---|---|
| Favored Enemy | 1, 6, 14 | 1, 2, 3 | Text | Choices |
| Natural Explorer (terrain) | 1, 6, 10 | 1, 2, 3 | Text | Choices |
| Fighting Style | 2 | 1 | Gear block | same + Choices |
| Archetype | 3 | 1 | Subclass picker | same |
| Hunter: Hunter's Prey / Defensive Tactics / Multiattack / Superior Hunter's Defense | 3 / 7 / 11 / 15 | 1 each | Text | Choices |
| ASI or feat | standard | | ASI only | ASI or feat |

### Rogue
| Feature | Levels | Picks | Before | Now |
|---|---|---|---|---|
| Expertise | 1, 6 | 2, 4 | Click skills twice | Choices (`c.expertise`) |
| Roguish Archetype | 3 | 1 | Subclass picker | same |
| ASI or feat | 4, 8, **10**, 12, 16, 19 | | Missed 10 (bug) | Fixed, ASI or feat |

### Sorcerer
| Feature | Levels | Picks | Before | Now |
|---|---|---|---|---|
| Sorcerous Origin | 1 | 1 | Subclass picker | same |
| Draconic dragon / Divine Soul affinity | 1 | 1 | `subclassOption` | same |
| Metamagic | 3, 10, 17 | 2, 3, 4 | Text; hand showed Quickened/Twinned to everyone | Choices (10 options); hand shows only chosen ones; the others are "Add if it applies" chips on spell cards |
| ASI or feat | standard | | ASI only | ASI or feat |

### Warlock (the live-game complaint)
| Feature | Levels | Picks | Before | Now |
|---|---|---|---|---|
| Otherworldly Patron | 1 | 1 | Subclass picker | same |
| Eldritch Invocations | 2, 5, 7, 9, 12, 15, 18 | 2, 3, 4, 5, 6, 7, 8 | **Text only** | Choices: 32 PHB + 15 Xanathar's, with prerequisites (Eldritch Blast, pact, level, hex/Hexblade) |
| Pact Boon | 3 | 1 | **Text only** | Choices (Chain, Blade, Tome) |
| Pact of the Tome cantrips | 3 | 3 | Not handled | Choices (any class; granted, not counted) |
| Mystic Arcanum | 11, 13, 15, 17 | one 6th/7th/8th/9th spell | Counter only | Choices; becomes a battle card using the existing counter |
| ASI or feat | standard | | ASI only | ASI or feat |

### Wizard
| Feature | Levels | Picks | Before | Now |
|---|---|---|---|---|
| Arcane Tradition | 2 | 1 | Subclass picker | same |
| Spellbook | every level | 2 | Level-up picker | same |
| Spell Mastery | 18 | one 1st + one 2nd from the spellbook | Text | Choices |
| Signature Spells | 20 | two 3rd | Text | Choices |
| ASI or feat | standard | | ASI only | ASI or feat |

### Artificer (Tasha's)
| Feature | Levels | Picks | Before | Now |
|---|---|---|---|---|
| Infusions known | 2, 6, 10, 14, 18 | 4, 6, 8, 10, 12 | Text | Choices (15 infusions, level-gated) |
| Specialty | 3 | 1 | Subclass picker | same |
| Armorer: Armor Model | 3 | 1 | Text | Choices |
| ASI or feat | standard | | ASI only | ASI or feat |

### Blood Hunter (2020)
| Feature | Levels | Picks | Before | Now |
|---|---|---|---|---|
| Blood Curses | 1, 6, 10, 14, 18 | 1, 2, 3, 4, 5 | Text | Choices |
| Fighting Style | 2 | 1 | Gear block | same + Choices |
| Crimson Rite | 2, 7, 14 | 1, 2, 3 (esoteric rites from 7) | Text | Choices |
| Order | 3 | 1 | Subclass picker | same |
| Profane Soul: patron | 3 | 1 | Text | Choices |
| Mutant: formulas | 3+ | 3 to 7 | Text | Text (not modelled) |
| ASI or feat | standard | | ASI only | ASI or feat |

## Races (all at level 1)

| Race | Choice | Picks | Before | Now |
|---|---|---|---|---|
| Dragonborn | Draconic Ancestry | 1 of 10 | Text | Choices; the Breath Weapon card shows the right type, shape and save |
| Half-Elf | +1 to two abilities (not CHA) | 2 | Text ("add with Edit") | Choices (applied to scores; "mark as done by hand" if already added) |
| Half-Elf | Skill Versatility | 2 skills | Text | Choices |
| Warforged | +1 to one ability (not CON) | 1 | Text | Choices |
| Warforged | Specialized Design skill | 1 | Text | Choices (tool still text) |
| High Elf | Wizard cantrip | 1 | Text | Choices (granted cantrip) |
| Fairy | Fairy Magic casting ability | 1 | Text | Choices (recorded) |
| Minotaur | Intimidation or Persuasion | 1 | Text | Choices |
| Githyanki | Decadent Mastery skill | 1 | Text | Choices |
| Kenku | Kenku Training | 2 of 4 | Text | Choices |
| Lizardfolk | Hunter's Lore | 2 of 5 | Text | Choices |
| Elf, Dwarf, Halfling, Gnome, Aasimar | Subrace | 1 | Chosen as a separate race | same |
| Human (+ any) | Extra language | | Text | Text (languages not tracked) |
| Variant Human | feat + skill + two +1s | | Not in the race list | Not in the race list (add a race entry in `data.js` first) |

## Not modelled (still text)
Tool and language picks, Totem Warrior per-tier animals, Blood Hunter mutagen formulas, Magic Initiate / Skilled / Weapon Master sub-picks (the feat is recorded, its details go in Notes or under Skills/Spells).
