# The Chronicler rework: build contract

Every agent reads this first. It is the only shared agreement between modules built in parallel.

## What we are building

The Chronicler replaces Roll20, WatchTogether and the DM's Excel combat tracker for one DM and a mixed-experience group of friends playing Curse of Strahd **fully remote on laptops** (1280–1920 wide, desktop only, long evening sessions, video on). It is a hobby build: working and clear beats perfect. Read `PRODUCT.md` (repo root).

Decided with the DM:
- Players roll **physical dice**; the app shows what to add. The DM rolls monsters with the desk **dice roller** (private).
- **Free movement**: anyone moves their own token any time; the app only measures (5 ft per square, diagonals also 5 ft).
- **Fog of war** revealed by hand by the DM (brush, box, cover again).
- **Players never see monster HP** (not on screen, not in data they subscribe to).
- **No chat.** No condition icons on tokens, no "your turn" nudge, no recap page.
- **Video for everyone** via Daily (seats beside the map). **Music**: DM-controlled YouTube video or playlist, each player sets their own volume.
- **Book setups**: fights from Death House with creatures placed hidden; reset button. **Monster workshop** for custom creatures/tokens.
- **Handouts**, **Tarokka reading**, **pings** (Alt+click), **spell area shapes**.
- **Two players may share one laptop** (one camera, two characters).
- DM has **two screens**: the Table (shared view + DM tools) and the **Desk** window (encounters, tracker, stat blocks, dice, music, notes).

## The look (binding)

The agreed sketch is `mockup/style-crpg.html` (open it at http://127.0.0.1:8765/style-crpg.html). Fantasy-RPG HUD feel inspired by modern CRPGs: warm firelit dark, worn bronze trim, one classic book serif. **Do not copy any game's art, logo or icons.**
- Use the CSS variables in `css/theme.css` (`--c-*`, `--r-*`, `--f-body`, `--fs-*`). Never hard-code another palette.
- One typeface: **EB Garamond** (`var(--f-body)`) for everything. Minimum text size 14px; body 16px. Labels may use small caps.
- **Not boxy**: soft radii (`--r-md`/`--r-lg`), round medallions for turn order, vignetted rounded video seats, the map frameless with edges fading into the room, one curved bronze-edged action bar at the bottom. Avoid boxes inside boxes; separate with space and hairlines (`--c-line`).
- `--c-fire` (amber glow) marks **whose turn it is and primary actions only**. `--c-overlay` (pale cyan) is reserved for map overlays (ruler, spell areas, pings). Red HP bars (`--c-hp`).
- Each character has one colour everywhere: `Session.colorOf(charId)`. DM colour `Session.DM_COLOR`. Foes `--c-foe`.
- **Fits the window, never scrolls the page**: the table and desk are `height:100%` layouts; panels scroll inside themselves if needed. Test at 1366×650 and 1680×920.
- Spent/used things stay in place, marked (struck through, greyed, "Spent"), never removed. State also shows by line style (solid/dashed/struck), not colour alone.
- Keyboard: every control is a real `<button>`/`<input>`; Escape closes popovers/dialogs; visible focus ring (`outline: 2px solid var(--c-bronze-hi)`).

## Code rules

- Plain browser JS, **no build step, no npm**, classic `<script>` files using globals (like the existing app). Each module is an IIFE that exposes one global object (e.g. `window.Table`).
- **Only edit the files you own** (list below). Need something from another module? Use its documented global; if it's missing, write a safe guard (`window.Music && Music.x()`) and say so in your report. Do not edit `index.html`, `js/session.js`, `js/navigation.js`, `css/theme.css` tokens, or other agents' files.
- Existing app globals you can use (read their files): `state` (characters, maps, activeMapId, viewMapId, currentUser, campaignId), `mapState`, `save()`, `saveNow()`, `showPanel(id)`, `campaignInfo`, `saveCampaignSettings()`, `compressImage(dataUrl,maxSize,quality,cb)`, functions in `js/map.js` (`openMapLocally`, `showMapToPlayers`, `redrawMap`, `placeTokens`…), `getMod`/stat helpers in `js/data.js`/`js/sheet.js`, `normalizeChar`.
- Characters: `state.characters[]` with `id, name, player, race, class, subclass, level, stats{str..cha}, maxHp, currentHp, tempHp, ac?, spells[], weapons[], spellSlots{}, usedSlots{}, resUsed{}, deathSaves{success,fail}, conditions[], portrait?` (check `js/persistence.js normalizeChar` and `js/sheet.js` for exact fields and helper functions like AC, spell DC, attack bonus). Change a character then call `save()`.
- Maps: `state.maps[] = {id, name, img|imgV, gridSize, tokens:[{id,name,type,x,y,img,charId,hidden,size}]}`; token x,y are **fractions of the map (0..1)**. `state.activeMapId` is the map players see.
- Do not break the existing panels (Characters, Battle Map, My Sheet, Party, Combat, Settings). The old Battle Map panel stays as the DM's map/token management screen.

## Shared foundation (`js/session.js`, already written; read it)

`window.Session`:
- `on(key, fn)` / `emit(key, value)` / `get(key)`. Keys: `combat`, `used`, `initRolls`, `music`, `handouts`, `tarokka`, `pings`, `areas`, `presence`, `fog` (object keyed by mapId), `dm` (whole DM-only object, DM screens only), plus app events `chars` (characters changed), `world` (maps/tokens changed), `panel` (a panel was shown, value = panel id), `launch` (after login), `me` (this laptop's characters changed), `buttons`.
- `isDM()`, `me()` → `{clientId, isDM, name, charIds}`, `myCharIds()`, `setMyChars(ids)`, `isMine(charId)`, `char(id)`, `colorOf(charId)`.
- Writes: `set(rest, value)` → `campaigns/<id>/session/<rest>`; `setDM(rest, value)` → `campaigns/<id>/dm/<rest>` (DM only); `setFog(mapId, ops)`; `newId(prefix)`.
- Combat: `combat()` → `{on, round, turn, order}`; `currentEntry()`; `isTurnOf(charId)`; `used(charId)` / `setUsed(charId, patch)`.
- Top-bar buttons: `addTopButton({id, label, icon, roles:['dm'|'player'], screens:['table'|'desk'], order, onClick(ev, el), badge()})`; `topButtons(screen)`. The table and desk top bars render these.
- `openDeskWindow()` opens `index.html?desk=1` (auto-logs in as the DM and shows the Desk panel). `isDeskWindow`.
- After login the app shows the `table` panel.

Data shapes (Firebase, see the comment at the top of `js/session.js`):
- `OrderEntry` (public turn order): `{ key, kind:'pc'|'npc', charId?, tokenId?, name, color?, img?, out? }` — no HP, no initiative number.
- `Combatant` (DM tracker, `dm/tracker/combatants/<key>`): `{ key, kind, charId?, tokenId?, monsterId?, name, init, ac, max, dmg, dmgText, cond:[], spare, hidden }`.
- `Monster` (`dm/monsters/<id>`, and the built-in ones in `js/encounters-data.js`): `{ id, name, size, type, alignment, ac, acNote, hp, hpFormula, speed, stats:{str,dex,con,int,wis,cha}, saves, skills, senses, immunities, resistances, languages, cr, xp, traits:[{name,text}], actions:[{name,text,toHit?,damage?}], reactions:[], tactics, partyNotes, img, color }`. `toHit` like `"+4"`, `damage` like `"2d4+2"` so the dice roller can make them clickable.
- `Encounter` (`js/encounters-data.js`): `{ id, num, name, where, mapHint, trigger, tactics, partyNotes, level, creatures:[{monsterId, count, inBook, hiddenAtStart}] }`.

## Book data (important)

Book content (fights, setups, stat blocks) must never be in the public repo. `window.MONSTERS` and `window.ENCOUNTERS` start EMPTY and are filled in place from the DM-only path `dm/book` after the DM imports `private/death-house.json` (git-ignored) from Settings. In offline test mode it auto-loads for the DM. Always read `window.ENCOUNTERS`/`window.MONSTERS` at render time (never cache a copy) and re-render on `Session.on('book')`. Players never have it (it's DM-only), so player screens must not depend on it.

## Mount points and module globals

| Module (owner files) | Global | Provides |
|---|---|---|
| Table screen `js/table.js`, `css/table.css` | `Table` | Renders `#table-root` (inside `#panel-table`): top bar (brand, place, top buttons, DM Combat switch, DM "Open desk"), turn order medallions, seats down both sides, `#tbl-map` (map mount), bottom HUD. Players' HUD: `Hand.render`. Exploring (combat off): player sees a sheet strip instead of the hand. DM HUD: the book-setup tray (creatures of the current encounter: on map / hidden / spare; Reveal all; Reset to book setup; Add from workshop). Seats: one per online laptop (`presence`) + DM; a seat with two characters shows two HP plates. Each seat contains `<div class="seat-video" data-video-key="<clientId>">` (DM seat: the DM's clientId). After rendering seats, calls `window.Video && Video.fillSeats(root)`. Seat shells must not be destroyed on every update (update plates in place) so video keeps playing. "Who's at this laptop?" picker after a player logs in (pick 1 or 2 characters whose `player` matches their name, or any), calls `Session.setMyChars`. Shared-laptop: hand tabs, auto-switch to whoever's turn it is. Initiative entry when combat starts and the player has no roll yet (`Session.set('initRolls/<charId>', n)`). |
| Hand `js/hand.js`, `css/hand.css` (classes prefixed `.hand-`/`.card-`) | `Hand` | `Hand.build(char)` → cards `[{id, cost:'action'|'bonus'|'reaction'|'free', costLabel, name, roll, foot, add (what to add, HTML), what (plain-language help), slotLevel?, area?:{shape:'cone'|'circle'|'line'|'cube', sizeFt}, icon}]` from the character's weapons, spells (with slots), class features and the everyday actions (Dash, Dodge, Disengage, Help, Hide, Ready). `Hand.render(el, {char, isTurn, used, onMarkUsed(cost), onPlaceArea(card)})` draws the arch-topped cards bar + popover on click ("what to add", help line, Mark used, Place area). Also `Hand.economyHTML(char, used, isTurn)` for the left Action/Bonus/Reaction/Movement block and `Hand.statsHTML(char)` for the right block (class, AC, DC, slots as gems, resources). |
| Map `js/map.js` (existing file, owner may refactor), `css/map-tools.css` | `MapView` | `MapView.mount(el)` moves the existing map canvas into `el` (and `MapView.mount(null)` / showing the Battle Map panel puts it back), sizes it to fill, redraws. Adds tools: move (own tokens for players, any for DM), ruler (feet), spell area (`MapView.placeArea({shape,sizeFt,origin?})`, stored in `session/areas`, removable), ping (Alt+click, `session/pings`, fades after ~4 s), DM fog brush / reveal box / cover again (`fog/<mapId>`), players see fog opaque, DM sees it hatched; hidden tokens drawn dashed for DM, not drawn for players; feet label while dragging; during combat, a player's own drag adds to `used/<charId>.moved`. `MapView.placeSetup(creatures, opts)` → click once on the map to drop that encounter's tokens (hidden) around the point, returns tokenIds; `MapView.reveal(tokenIds)`, `MapView.addToken(spec)`. Toolbar rendered inside the mount (top right, pill group). |
| Desk `js/desk.js`, `css/desk.css` | `Desk` | Renders `#desk-root`: encounters list (from `ENCOUNTERS` + `dm/progress`), clicking one shows Prepare map / Show to players / Load setup; combat tracker (DM data in `dm/tracker`; damage box accepts running totals like `7+5`; bloodied/down colouring; conditions; spares with Bring in; Roll monster initiative; collects `session/initRolls`; Start/End combat; Next turn writes `session/combat` and resets `session/used/<charId>` at the start of that character's turn); stat block of the selected monster with clickable to-hit/damage (calls `Dice.roll(expr, label)`); notes (`dm/notes`); mounts `#desk-dice` → `Dice.mount(el)` and `#desk-music` → `Music.mountDM(el)`. Exposes `Desk.startCombat()`, `Desk.endCombat()`, `Desk.nextTurn()` for the table's DM Combat switch. Also a "Change map" drawer used by both DM screens: `Desk.openMapPicker()` (Prepare only you see it / Show to players now). |
| Book data + workshop `js/encounters-data.js`, `js/workshop.js` | `ENCOUNTERS`, `MONSTERS`, `Workshop` | `window.MONSTERS` (built-in stat blocks for every Death House creature) and `window.ENCOUNTERS` (Death House fights in order) built from the DM's `Death_House_Combat_Tracker.xlsx` and `Death House.pdf`. `Workshop` renders `#workshop-root` (`#panel-workshop`): create/edit custom monsters with token image upload (compress with `compressImage`), saved to `dm/monsters`. `Workshop.allMonsters()` merges built-in + custom. `Workshop.pick(cb)` opens a picker dialog (used by "Add from workshop"). |
| Video `js/video.js`, `css/media.css` (section `/* video */`) | `Video` | Daily call-object (daily-js is loaded from unpkg in index.html). Room URL from `campaignInfo.dailyRoom` (add a field to Settings via JS: inject into the Settings panel's campaign section at runtime, DM only, and save with `saveCampaignSettings`-style `fbSet('campaignIndex/<id>')`). Joins on launch, user name = `JSON.stringify({clientId, name})`. `Video.fillSeats(root)` attaches each participant's `<video>` into the matching `.seat-video[data-video-key]`; placeholder (portrait or initials) when no video. Mic/camera toggles as top buttons (`Session.addTopButton`). Gracefully does nothing (placeholders) when no room is set or Daily fails. |
| Music `js/music.js`, `css/media.css` (section `/* music */`) | `Music` | YouTube IFrame API (load it yourself), hidden player; follows `session/music` (video or playlist, play/pause, position synced from `setAt`). Player: top button "Music 60%" with a volume popover (volume per device in localStorage). DM: `Music.mountDM(el)` → library (`dm/musicLibrary`) of named Playlist/Video entries with tags, one click plays for everyone, Previous/Next for playlists, Add link (paste URL + name, detects `list=`), suggested track for the current encounter (encounter `music` tag optional), play/pause, progress, own volume. |
| Dice + handouts + Tarokka `js/dice.js`, `js/handouts.js`, `css/extras.css` | `Dice`, `Handouts` | `Dice.mount(el)`: d4–d20 buttons (each click adds one die; count badge; tray chips you click to remove), typed expressions (`2d6+2`), Bonus −/+, Advantage/Disadvantage for a single d20, Roll/Clear, big total with each die, last 5 rolls, "Only you see these rolls." `Dice.roll(expr, label)` for stat-block clicks. `Handouts`: DM top button "Handouts" (table+desk) opens a drawer: library (`dm/handoutLibrary`, upload image + title + text), Show to players (`session/handouts`). Players: a toast "The DM showed you a handout" that stays lit until opened, a viewer, and a "Handouts" top button listing shown ones. DM top button "Tarokka": deal 5 face-down cards (`session/tarokka`), DM picks each card's name/text (provide the 54-card deck names as a list to choose from) and turns them over one by one; players see the overlay and the cards flip. |
| Theme `css/theme.css` (below the token block), `DESIGN.md` | — | Restyle the whole existing app (login, top bar, nav tabs, characters, creator modal, sheets, party, combat, settings, old battle map panel) to the look, dark only, by overriding `css/styles.css` variables and rules. Hide the light/dark toggle. Write `DESIGN.md` describing the system. |

## Testing

Firebase is live with real campaign data: **never write to a real campaign.** Use the offline test mode instead:
- Serve the repo root yourself: `python -m http.server <port> --bind 127.0.0.1` from `C:\Users\vandy\code\mbadndadventures`, run in the background, with a port from 8701–8799 that nobody else is using (check first); stop it when you finish. (Port 8765 serves only the `mockup` folder; don't use it.)
- Open `http://127.0.0.1:<port>/index.html?fake=1&dm=1` (DM) or `?fake=1&player=Lacey&chars=ade` (a player) or `?fake=1&player=Matt&chars=ade,sza` (shared laptop). `js/dev-fake.js` replaces Firebase with an in-browser store that syncs between tabs of the same browser, seeded with campaign `test-rework`: Adelaide (ade, Sorcerer 3, 9/14), Szardrin (sza, Rogue 3), Hexxus (hex, Monk 3, at 0 HP) and map `m1` with tokens. Add `&reset=1` to reseed. Each tab is its own "laptop" (sessionStorage).
- Use the built-in browser tools (`mcp__Claude_Browser__*`) to look at it at 1366×650 and 1680×920 and click through; reset the viewport (`resize_window` preset desktop) and close your tabs when done. Several agents test at once: use your own port and your own tabs.
- `node --check` every JS file you touch. Fix console errors your code causes.

Report back: what you built, files touched, globals exposed, what you could not do, and any contract gap you had to guard against.
