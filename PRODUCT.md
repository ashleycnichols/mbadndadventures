# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **The DM** runs live, fully remote D&D 5e sessions for a small group of friends, currently Curse of Strahd. They run the session on a laptop with two monitors and want one screen for the table (map) and one for their desk (combat tracking, stat blocks, notes, music).
- **The players** are a mixed group: some know 5e well, some are still learning it. Everyone joins from a laptop. Screens should explain things like bonus actions and reactions in passing rather than assume them.

## Product Purpose

The Chronicler is a private campaign platform for one group of friends. It holds characters (creation, sheets, level-up) and is being reworked into the single place a live session happens, replacing a mix of Roll20, a WatchTogether room for music, and the DM's Excel combat tracker.

Success: the group plays a whole session in the Chronicler without opening Roll20, WatchTogether or the spreadsheet, and players can find what they can do on their turn at a glance.

## Positioning

Built around one group's own characters and one DM's prep. Book encounters arrive pre-placed from the DM's own copy of the adventure, the DM's tracker mirrors how they already run combat, and the player view is centred on "what can I do right now" instead of a generic virtual tabletop toolbar.

## Operating Context

- Live sessions only, all remote, on laptops, with video for everyone and no text chat.
- Players roll physical dice; the app shows bonuses and damage dice but does not roll for players. The DM rolls monsters privately (the app may roll monster initiative for them).
- The DM plays music from YouTube; everyone hears the same moment and sets their own volume.
- Prep material lives in the DM's PDFs (Curse of Strahd, Death House, Icewind Dale) and an Excel tracker per adventure (index of fights with area, trigger, enemies, done; per-fight tactics, "this party" advice, stat block, initiative and running damage).

## Capabilities and Constraints

Existing (keep working): campaigns with DM passphrase, character creator, full sheet, level-up, class features and resources, spell slots, rests, death saves, conditions, concentration, DM notes, multiple maps, token library, zoom/pan, grid snap, hidden tokens, DM combat table.

Planned:
- Player screen: initiative row, map, party list, and a "hand" of cards (one per action, bonus action, reaction, spell, item) that shows to-hit, damage, cost and slots, and marks actions used. A DM combat toggle brings the hand and initiative in for everyone.
- Map: hand-revealed fog of war (brush, box, re-cover); line-of-sight from walls may come later. Free token movement, distance shown while dragging, ruler tool, 5 ft per square including diagonals. Pings (Alt+click). Spell area shapes (circle, cone, line, cube).
- Tokens: book setups per map placed by Claude from the DM's PDFs, loaded hidden, with reset; monster workshop for new creatures; player-supplied portraits as tokens.
- DM desk (second window): encounter list, live tracker with running damage and spares, stat blocks with tactics notes, party stats, DM notes, music controls.
- Handouts pushed full-screen to players, with a drawer to reopen them. Tarokka reading: DM picks or draws five cards, players see them face down and the DM flips each.
- Video for everyone via Daily (free tier, 10,000 participant-minutes a month).
- Music: DM-controlled synced YouTube player; per-player volume and mute.

Not wanted: text chat, dice log, AI game master, condition icons on tokens, "your turn" nudge, session recap page, phone or tablet layouts.

Constraints: plain HTML/CSS/JS with Firebase Realtime Database, no build step, hosted from a public GitHub repo, so book content (maps, text, setups) lives only in the database, never in the repo. Players never see monster HP. Hidden information is kept in DM-only database paths but is not cryptographically protected; acceptable for a friends' game.

## Brand Commitments

The name is The Chronicler.

## Evidence on Hand

- Real campaign data in Firebase (characters, maps, tokens).
- DM's Death House combat tracker: `C:\Users\vandy\OneDrive\Documents\DnD\Strahd 2026\Death_House_Combat_Tracker.xlsx`.
- Party for Strahd: Hexxus, Adelaide, Szardrin (monk, sorcerer, rogue); also NPC HP list in `Strahd Initiative.xlsx`.
- Book PDFs in `C:\Users\vandy\OneDrive\Documents\DnD\Strahd 2026\` (copyrighted; private use only).
- Reference the DM liked for the player screen layout: an AI-run 5e table with initiative row, central map, a fanned hand of action cards and a party list (screenshot shared in conversation, 28 Dec 2026).

## Product Principles

1. The table is the screen: the map and the current turn stay central; everything else supports them.
2. Show what you can do now: a player should find their options for this turn without opening the full sheet.
3. The DM keeps the secrets: monster HP, hidden tokens, fog and prep notes never show on player screens.
4. Explain in passing for newer players, never slow down the experienced ones.
5. Prep once, play smoothly: book setups and the tracker remove work during the session, not add it.
