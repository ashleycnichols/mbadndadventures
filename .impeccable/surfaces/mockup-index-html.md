---
version: 1
slug: "mockup-index-html"
primary_target: "mockup/index.html"
related_targets: []
---

# Session screens mockup

Scope: clickable local mockup of four screens of the reworked Chronicler session: player in combat, player exploring, DM table screen, DM desk (second monitor). Synthetic data (Death House, Area 29, Strahd party). For feedback before the real rework.

Mode: operate. Audience: one DM and a mixed-experience group of friends on laptops, all remote, long evening sessions with video on. Job: players find what they can do this turn at a glance; the DM runs the map, fog, tokens and the combat tracker without a spreadsheet. Must not feel busy or be hard to read.

Constraints: plain HTML/CSS/JS, no build step; laptop widths 1280 to 1920; players never see monster HP; no chat, no dice log.

## Direction contract

THESIS: The session as a fortune-teller's table: the map is the cloth in the middle, everyone sits around it on video, and your options this turn are a hand of cards dealt in front of your seat. It refuses the virtual-tabletop default of icon toolbars and tabbed side panels.

OWN-WORLD: Black velvet ground (#0E0B12) with a plum-tinted lift for panels, gilt (#C9A24A) for the live turn and primary actions only, oxblood (#5B1A24) for card cost labels and danger, ivory card faces (#E9DFC8) with dark ink for anything you read closely. One colour per character carried through seat, token ring, initiative card and ping. Cinzel only for names and card titles; Alegreya Sans for every label, number and control. Map overlays use one reserved pale cyan.

STORY: A player sees whose turn it is from the dealt turn cards and the lit seat, reads their own action, bonus and reaction state, picks a card and reads what to add to their roll, then drags their token and sees the distance. The DM flips combat on, reveals fog, places book creatures and runs damage on the desk.

FIRST VIEWPORT: Header with the place name. Turn order dealt as cards across the top, current turn larger and gilt. Video seats down both sides of the map, two per side, each with name and HP plate. Map fills the centre. Your hand of six cards along the bottom, the playable one lifted, with action, bonus and reaction pills to its left and your quick stats to its right.

FORM: Seats at the table, dealt position 1 of 3 (lead), seed:9902ede7821328ce. Direction world: Fortune cards (pick card), seed:a3864b1a695858c5.

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
