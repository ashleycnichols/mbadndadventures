# The Chronicler: design system

> This system replaced the earlier "Fortune cards" direction at the DM's request. The DM asked for "the style and feel of Baldur's Gate 3". We read that as a genre feel: a modern fantasy CRPG HUD, firelit, bronze-trimmed, bookish. We copy no art, logos, icons or layouts from that game or any other. The agreed sketch is `mockup/style-crpg.html`.

## Thesis

The screen is a table in a dark room, lit by one fire. Nothing is a grey box. Surfaces are worn leather and old bronze. Text is set in one book serif. Light (amber fire) shows where the action is: whose turn it is, and the one button you should press. Everything else stays quiet so the map and the current turn hold the eye.

The tokens live at the top of `css/theme.css`. Every module uses them; nobody hard-codes another palette. The old app's variables in `css/styles.css` (`--parchment`, `--gold`, `--text-main`...) are re-pointed to these tokens in `css/theme.css`, so old and new screens match. The app is dark only; the old light/dark switch is hidden.

## Palette

| Token | Value | Role |
|---|---|---|
| `--c-ground` | #0F0C0A | The page. Body gets a warm radial light from `--c-ground-hi` (#2A1F17) at the centre, falling to `--c-inset` at the edges. |
| `--c-surface` | #1A1511 | Panels: sheets, sidebars, dialogs. |
| `--c-surface-2` | #231C16 | Raised blocks inside a panel, hovered rows, the top of a panel's gradient. |
| `--c-surface-3` | #2C2219 | Cards, chips, selected pills. |
| `--c-inset` | #0C0907 | Wells: text inputs, the map void, dialog backdrops. |
| `--c-line` | bronze at 18% | Hairlines between things. The default edge. |
| `--c-line-2` | bronze at 35% | Stronger edges: inputs, outlined pills, dialog rims. |
| `--c-bronze` / `-hi` / `-lo` | #8E6E45 / #C8A877 / #4A3A27 | Trim. `-hi` for bronze text, focus rings and selected rings; plain bronze for medallion rims and rules; `-lo` for fading rules and scrollbars. Plain bronze is not a text colour (3.9:1). |
| `--c-text` | #ECE1CB | Body text (about 14:1 on surface). |
| `--c-muted` | #AE9E84 | Secondary text, labels (about 6.9:1). |
| `--c-faint` | #7E705C | Decoration only (spent pips, dashes). Never text: 3.8:1. |
| `--c-fire` | #E9A04A | **Reserved**: the live turn and primary actions. With `--c-fire-ink` (#1F130A) for text on fire and `--c-fire-glow` for halos. |
| `--c-hp` / `-hi` / `-lo` | #B3302A / #D24A3F / #3A1412 | HP bars (always red, on a `-lo` well). |
| `--c-bloodied` | #D98A3B | Bloodied (HP at half or less). The old `--amber`. |
| `--c-bad` | #E0645A | Danger text: damage buttons, "Down", delete, errors, LIVE. The old `--blood`. |
| `--c-act` / `--c-bonus` / `--c-react` | #E0B25C / #5FB79A / #A88BDB | Turn economy: action, bonus action, reaction. `--c-bonus` also serves as the "healthy / done" green (old `--green-health`); `--c-react` as the old `--blue` (temp HP, concentration) and spell-slot gems. |
| `--c-overlay` | #9FD9E6 | **Reserved** for map overlays: ruler, spell areas, pings, fog brush. Nowhere else. |
| `--c-foe` | #C24A3E | Enemy rims and dots. |
| Character colours | `Session.colorOf(charId)` | One colour per character, everywhere (dot, medallion rim, token rim). DM: `Session.DM_COLOR`. |

## Type

One typeface: **EB Garamond** (`--f-body`) for everything. No display face, no sans. Numbers in stats use lining figures (`font-variant-numeric: lining-nums tabular-nums`).

| Token | Size | Use |
|---|---|---|
| `--fs-xs` | 14px | The floor. Pills, chips, small labels, meta lines. Nothing is smaller. |
| `--fs-sm` | 15px | Labels (small caps), secondary lines, buttons in dense places. |
| `--fs-md` | 16px | Body text, inputs, tabs, primary buttons. |
| `--fs-lg` | 19px | Names on cards and seats, the round counter. |
| `--fs-xl` | 22px | Section headings, dialog titles, the brand. |
| (title) | 44–72px | Only the login title, weight 600, tracked +6%. |

- Weights: 400 body, 500 for emphasis in running text, 600 for names and headings, 700 only on fire buttons and ribbons.
- Labels are **small caps** (`font-variant-caps: small-caps`, tracking +5–8%), not uppercase. The old app's inline `text-transform:uppercase` is converted to small caps in `theme.css`.
- Italic for help lines and flavour ("Manage your character"), never for numbers.

## Shape

| Token | Value | Use |
|---|---|---|
| `--r-sm` | 8px | Inputs, list rows. |
| `--r-md` | 14px | Blocks inside panels, option cards, stat tiles, toasts with text. |
| `--r-lg` | 18px | Panels, dialogs, character cards, video seats. |
| `--r-pill` | 999px | Every button, chip, tab group, filter, map toolbar. |
| 50% | | Medallions (turn order, portraits, tokens), close buttons, +/− steppers. |
| `--shadow-1` | 0 6px 18px black 50% | Cards lifted off the ground. |

The map has 22px corners and its edges fade into the room (mask on the table; inset vignette on the old Battle Map page). The bottom HUD is one curved piece (wide elliptical top corners) with a bronze top edge and a small bronze diamond at its centre. The same diamond marks the top of the login card.

## Not boxy: the rules

1. **No boxes in boxes.** A panel may hold raised blocks; a raised block holds rows and hairlines, never another framed block. Inside a panel, a raised block has no outline: the step from `--c-surface` to `--c-surface-2` is enough.
2. **Edges are hairlines.** Use `inset 0 0 0 1px var(--c-line)` (a box-shadow, so it follows the radius) rather than 2px borders. Gold 2px frames from the old app become 1px `--c-line-2`.
3. **Rules fade.** Section headings, the top bar and dialog headers end in a 1px gradient line that fades out (`bronze → transparent`), never a full-width hard rule.
4. **Separate with space first**, hairlines second, surfaces third.
5. **Round everything** that you can press: pills for buttons, circles for medallions. Square corners are a bug.
6. **No chrome on the map.** Tools float on it as one pill group.

## Fire and overlay reservations

- `--c-fire` appears in exactly these places: the primary button of a screen or dialog (`.btn-primary`), the active nav tab's underline (with a faint fire glow behind the tab), the live turn (medallion ring, seat rim, "Your turn" ribbon, lifted card), and the "Your turn" heading in the HUD. Selection elsewhere (role buttons, option cards, active filter, active creator step) uses a `--c-bronze-hi` ring instead.
- One primary per view. A dialog's secondary actions are outlined pills.
- `--c-overlay` cyan is for things drawn on the map by the ruler, spell areas, pings and the fog brush, so they never read as UI.

## Components

**Buttons**
- *Primary* (`.btn-primary`, `.btn-gold`): fire gradient pill, `--c-fire-ink` text, weight 700, 16px. Hover: brighter plus fire glow. Pressed: 1px down. Disabled: greyed, no glow.
- *Secondary* (`.btn-secondary`, `.control-btn`): pill, 5% text-tint fill, `--c-line-2` edge; hover edge `--c-bronze-hi`. Coloured variants (Heal green, Damage red) keep their colour on the edge and text only.
- *Danger confirm*: `--c-bad` fill with `--c-fire-ink` text, only inside a confirm dialog.
- *Icon/close*: 32–34px circle, faint fill, muted glyph turning to text colour on hover.

**Pills and chips**: quick tokens, filters, creator steps, map tabs, conditions. Unselected: faint fill, muted text. Selected: `--c-surface-3` with a 1.5px `--c-bronze-hi` ring and text colour. Done steps get a green check and a hairline ring.

**Panels**: `--r-lg`, a top-lit gradient (`--c-surface-2` at the top fading to `--c-surface`), an inset `--c-line` hairline, `--shadow-1`. Sidebars and the settings sheet follow this.

**Medallions**: circles with a character-coloured 2px ring, a 2px dark gap and a 1px bronze outer ring. The live one is larger with a fire outer ring and glow. Used for turn order, portraits on character cards, token thumbs.

**Seats** (video): `--r-lg`, vignetted (radial dark gradient plus inset shadow), name plate fading up from the bottom with name, HP figures and an HP bar. Live turn: fire inner rim and warm glow plus the "Your turn" ribbon.

**Cards** (character cards, option cards, hand cards): no left accent bars or heavy borders. Character cards: top-lit surface, hairline, lift 2px on hover. Hand cards: arch-topped, art area above, cost in its economy colour, name, roll line.

**HUD bar**: one curved bronze-edged piece at the bottom: economy (Action / Bonus / Reaction / Movement) left, the hand centre, the character's stats right.

**Top bar**: no box. Near-black fading to the page, a bronze rule fading at both ends, brand left in 22px semibold, tabs as text with a fire underline on the active one, account pill right.

**Drawers and dialogs**: `--r-lg` panel on a blurred `--c-inset` backdrop (78%). Header: title at 22px with a fading bronze rule under it, close circle on the right. Body scrolls inside; footer stays visible with Back on the left and Cancel + one primary on the right. Escape closes. Dialogs never exceed the window height.

**Inputs**: `--c-inset` wells, `--c-line-2` edge, `--r-sm`; focus: `--c-bronze-hi` edge plus a soft bronze halo. Labels in small caps above. Search fields are pills.

**Toasts**: a pill of `--c-surface-3` with a thin coloured rim (red for warnings, bronze for news), centred near the bottom, 16px text. A toast that needs action (a new handout) stays until opened.

## States

| State | How it shows (never colour alone) |
|---|---|
| Live turn | Fire ring and glow on the medallion and seat, "Your turn" ribbon, larger medallion, bold name. |
| Spent / used | Stays in place. Name struck through, art greyed, a "Spent" tag; resource dot becomes an empty ring; slot gem dashed and faint. |
| Hidden (DM only) | Dashed outline, reduced opacity, on tokens and in token lists. Players never see it. |
| Down (0 HP) | Greyscale and dimmed seat/medallion, "Down" in `--c-bad`, death saves listed in words. |
| Bloodied | `--c-bloodied` on the HP figure. Bar stays red. |
| Disabled | Desaturated, no glow, `cursor: not-allowed`. |
| Selected | `--c-bronze-hi` ring (not fire). |
| Focus | `outline: 2px solid var(--c-bronze-hi)`, 2px offset, on every control. |

## Motion

Small and warm. Hover and selection transitions 120–150ms ease-out on colour, ring and shadow. Cards lift 2px on hover; the active hand card lifts 10px. Pings fade over about 4s. Card flips (Tarokka) are the only large motion. With `prefers-reduced-motion`, transforms and lifts are dropped and only colour changes remain.

## Accessibility

- Text contrast at least 4.5:1: `--c-text` and `--c-muted` on any surface pass; `--c-bronze-hi`, `--c-bad`, `--c-bonus`, `--c-react` pass as text; plain `--c-bronze` and `--c-faint` do not and are used only for lines and decoration.
- Minimum text 14px; body 16px. `theme.css` lifts the old app's small inline sizes (0.7rem etc.) to 14px.
- Every control is a real `<button>` or `<input>`, reachable by keyboard, with the bronze focus ring. Escape closes popovers and dialogs.
- State is carried by line style (solid, dashed, struck) and words as well as colour.
- Desktop only, 1280–1920 wide. The table and desk fit the window (test at 1366×650 and 1680×920); panels scroll inside themselves.
