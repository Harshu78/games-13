# Block Builder — OG Upgrade Design Brief (G0/G1)

Role: Game Designer/Researcher. Status: for Lead approval before G2/G3.
Source checked: `WORKFLOW.md` + current `site/block-builder/index.html`
(28×28 island, 9 block types, 5 hearts, 180s day cycle, Creative-only,
landscape HUD, third-person hero, minimap, hotbar, Night Walkers).
Original-game mechanics (voxel break/place, 9-slot hotbar, day–night
danger, Creative fly, mobile joystick-left/buttons-right) were already
researched by Lead; not re-researched here.

**Non-negotiables kept:** landscape layout, visible third-person hero
(camera toggle stays), minimap top-left, hotbar bottom-centre, joystick
bottom-left, action buttons right, day–night cycle, Night Walkers,
English-only UI, original names/assets only, single HTML file, smooth on
a low-end phone. **Ponytail ultra:** cut scope the need doesn't justify,
never cut quality/concept. Every cut below is named, with its reason.

---

## 1. Core loop

```
Explore a biome → gather (wood/stone/food/ore)
      ↑                        ↓
Survive the night ← build shelter + torches ← craft tools/bed/chest
      ↓
Quest done → unlock next goal → go deeper/farther (cave, snow, desert)
```

- **30-second loop:** walk, break, place, see the world change, eat.
- **One-day loop (180s cycle, keep):** morning gather/craft, afternoon
  build/explore, dusk get home + torches, night defend or sleep.
- **Long loop:** 7 quests (§6) walk the player through every biome and
  system exactly once; after that, free building + surviving harder
  nights is the game. No fake endgame.
- **Two modes, chosen on the start card:**
  - **Survival** (default, the OG upgrade): finite inventory counts,
    hunger, tools matter, no fly.
  - **Creative** (existing behaviour, kept whole): unlimited blocks,
    fly ON available, no hunger, no damage, quests hidden.
  - Mode is per-save. Switching = reset confirm (existing reset flow).
    *Why:* fly + unlimited blocks silently delete hunger/night danger;
    one mode each keeps both promises honest. No third mode.

## 2. Features — must / should / later

### Must (this upgrade; game is not "OG" without each)
1. 64×64 world, 4 biomes + river/lake + mountains + village + 2 caves (§3).
2. Survival inventory: hotbar counts, block drops, tool-gated ores.
3. Tools + crafting-lite menu (§7). No crafting grid.
4. Hunger + 3 foods (§5). Health regen tied to hunger.
5. Torch (light + walker deterrent), bed (skip night), chest (storage) (§8).
6. Mobs: 3 day animals, Night Walker + Cave Crawler + cave bat (§9).
7. Quest card, 7 quests with auto-detection (§6).
8. First-30-seconds tutorial by doing (§11).
9. Save v3: deterministic world + player-edit diff only (§12).
10. Ambience: birds/butterflies by day, fireflies by night, clouds,
    distant sea/mountain backdrop, sound hooks + music toggle.
11. Hero outfit choice: 3 colours on start card (teal default = current).

### Should (only if Must lands smooth; drop in this order, last first)
1. Rain sometimes (visual + sound only; no gameplay effect).
2. Villagers ×3 wandering the village by day, one-line tips on tap.
3. Wheat patch at village farm → bread crafting (else bread is chest-only).
4. Moon Shard drop from Walkers → craft Lantern (brighter torch).
5. Photo/camera already exists; add "hide HUD" long-press on camera btn.

### Later (explicitly NOT now — named so nobody builds them by drift)
Multiplayer, accounts, leaderboard, premium (app stage, the project owner's OK) ·
infinite/procedural terrain (64×64 fixed world is the product) ·
redstone-like circuits, enchanting, potions, dimensions/portals ·
villager trading, farming beyond wheat, breeding animals ·
boats/minecarts/horses · armour · bow/arrows · boss mob ·
texture packs / custom skins upload · weather gameplay effects.
*Reason for all:* none serves the core loop above at phone scale; each
is a system to balance, save, and QA. Revisit only on the project owner's ask.

## 3. Map plan — 64×64, deterministic

Coordinates: `x` 0–63 west→east, `z` 0–63 north→south, `y` up.
Block at height `h` has its top at `y = h+1`. Keep `WATER_Y = 3.32`
and plains `h ≈ 5–6` so existing physics/water code carries over.
World gen is a pure function of (x, z) + fixed seed — same world every
load, which is what makes diff-saving (§12) possible.

```
        x=0        16        32        48        63
 z=0    [ Snow hill ][  north plains  ][  Mountains  ]
        [  peak(8,7) ][                ][ peak(55,8)  ]
 z=16   [ Forest   ][ Plains ][ VILLAGE ][ Mtn cave ]
        [          ][        ][ (24-36,  ][  (50,14) ]
 z=32   [ Forest   ][ Plains ][  24-36)  ][  Plains  ]   <- river runs
        [ cave     ][ spawn(30,38)        ][          ]      (50,18)->(44,26)
 z=48   [ Forest   ][  LAKE (22,54) r6   ][  DESERT   ]      ->(38,32)->(34,42)
        [          ][        ][          ][  (44-63,  ]      ->(28,50)->lake
 z=63   [ south meadow shore ][ shore ][   42-63)   ]
```

### 3.1 Zones (builder: implement in this priority order)
Priority when zones overlap: **water > village flatten > paths >
desert > snow-by-height > mountain rock > forest/plains surface.**

| Zone | Area (x, z) | Height rule | Surface / dressing |
|---|---|---|---|
| Snow hill | x 0–18, z 0–16 | Gaussian peak at (8,7), h→13, falloff r≈11 | Snow block where h≥10, stone h 8–9, grass below; 6 pine trees (dark leaves) on h 6–8 |
| Mountains | x 44–63, z 0–20 | Peaks (55,8) h→16, (48,16) h→12, falloff r≈10 | Stone surface h≥9, grass h≤8 on south slope; snow cap h≥14; exposed coal specks on cliffs |
| Forest | x 0–20, z 20–48 | base h 5–7, gentle noise | Grass; dense trees (seeded, ~1 per 14 cells), berry bushes ~10, flowers/grass tufts decor |
| Plains | x 20–44, z 16–46 (minus village/river) | base h 5–6 | Grass; sparse trees ~1 per 60 cells, flowers; **spawn (30,38)** facing north to village |
| Village | x 24–36, z 24–36 | flattened plateau h=6 | §3.3 |
| Desert | x 44–63, z 42–63 | dunes h 5–7, `round(6+sin(x*0.5)+cos(z*0.4))` clamp | Sand surface + 3 deep, cacti ~8 (2–3 high, hurt on touch: ½ heart + knockback), 1 dead bush decor, sandstone = sand for now (no new type) |
| River | polyline (50,18)→(44,26)→(38,32)→(34,42)→(28,50) | carve bed h=2 within dist ≤1.5 of line, banks h=3–4 within ≤2.5 | Sand bed/banks, water plane above; fordable at banks, swim in channel (existing swim) |
| Lake | centre (22,54), r=6 | bowl: bed h=2 at r≤4, shore h=3–4 at r 5–7 | Sand shore; 3 lily-pad decor planes; fish shadow circles under water (decor only, no fishing) |
| Sea border | outside 64×64 | — | Existing water plane extended; invisible wall at edge (existing clamp). Minimap shows island in sea. |

Base height (plains/forest): `h = 6 + round(sin(x*0.30)*0.8 +
cos(z*0.26)*0.8)` then apply zone rules above; clamp h 2–16.
Seeded scatter (trees/bushes/flowers/cacti) uses existing `rng(seed)`
with a fixed seed, and **exclusion test**: never on village, paths,
river/lake (dist check), spawn 3×3, or another tree's 3×3.

### 3.2 Caves + ores (hand-placed, not procedural)
- **Mountain Cave** — entrance mouth at (50, h≈8, 15) on the south
  slope, 2 wide × 3 high, torch-lit first 4 blocks (teaches "cave =
  torches"). Tunnel descends south-west: (50,15)→(47,20)→(45,24),
  floor dropping 1 per 4 steps, ending in a chamber 7×5×4 centred
  (44, y≈2, 26). Coal veins on tunnel walls (6 blocks), Iron veins in
  chamber (5), 1 Gold block deep corner (44,1,28) as the "wow" find.
- **Forest Cave** — entrance at (10, h≈5, 36) under a big tree,
  short tunnel (10,36)→(8,41), small chamber 5×4×3 at (8, y≈2, 42).
  Coal ×4, Iron ×2, chest with 2 Bread + 3 Torch (first-cave reward).
- Ores are stone variants: **Coal Ore, Iron Ore, Gold Ore** block types.
  Also sprinkle: coal in any stone below y≤4 (seeded 1.5%), iron
  below y≤2 (0.7%) so digging anywhere can pay off; gold cave-only.
- Cave darkness: below y≤4 with no sky column above, ambient light
  drops (reuse night lighting lerp by "underground" factor) — torches
  and fireflies do the work. Glow bats (§9) mark chambers.

### 3.3 Village (plateau h=6, x 24–36, z 24–36)
- **4 houses**, footprint 5×4, walls planks/log corners, brick or
  planks pitched roof, glass windows, door gap 1×2 (no door item —
  open doorway, ponytail), torch inside each:
  H1 (25–29, 25–28) bed + chest(3 Bread) · H2 (32–36, 25–28) chest
  (2 Apple, 4 Torch) · H3 (25–29, 32–35) empty, "your house" starter
  (quest 3 target) · H4 (32–36, 32–35) bed + crafting hint sign.
- **Paths:** gravel-look = Dirt path blocks (reuse Dirt, darker tint
  via type `Path` only if Art asks; else Dirt) in a cross: x=30–31,
  z 24–38 (to spawn) and z=30–31, x 23–38, plus **bridge** over river
  at z=32, x 37–40: planks at h=5 with log rails.
- **Lamps:** log post 3 high + torch on top at (24,24), (36,24),
  (24,36), (36,36), (30,30) centre well: 3×3 stone ring, water centre.
- **Farm (Should):** x 33–36, z 37–40 wheat rows beside H4; harvest
  with BREAK → Wheat; regrows after 1 day cycle.
- Village is a **safe-ish** zone: lamp/torch light radius (§8) keeps
  Walkers from spawning inside x 23–37, z 23–37; they can still walk in.

## 4. Blocks & items (final list — nothing else ships)

Existing 9 stay: Grass, Dirt, Stone, Log, Planks, Leaves, Sand, Glass,
Brick. New placeable: **Snow, Torch, Bed, Chest, Coal Ore, Iron Ore,
Gold Ore** (ores placeable = decoration/storage of value).
Non-placeable items: Stick, Coal, Iron, Gold, Wool, Wheat(Should),
Apple, Bread, Berries, Moon Shard(Should), tools (§7).
Hotbar = 9 slots; anything beyond 9 lives in chest or is swapped via
the Bag panel (§10) — no 27-slot inventory screen (ponytail: chest +
hotbar + bag list is enough at this scale).
Drops (Survival): Grass→Dirt, Stone→Stone, Log→Log, Leaves→20% Apple
(else nothing), Sand→Sand, Glass→Glass, Snow→Snow, ores→Coal/Iron/Gold
item (needs pickaxe tier, §7; wrong tool = no drop + hint toast),
Torch/Bed/Chest→themselves. Creative: unlimited, no drops needed.

## 5. Hunger / food loop

- Hunger bar: 10 points, shown as 5 food icons (full/half/empty)
  under hearts, top-left. Start 10.
- Drain: −1 per 45s walking/exploring; −1 extra per 20s sprinting/
  swimming/fighting (any BREAK-on-mob). Standing still: −1 per 90s.
  A full bar ≈ one day of normal play. Forgiving on purpose.
- Effects: hunger ≥7 → hearts regen +1 per 12s (replaces current
  daytime-only regen). Hunger ≤3 → move speed ×0.8, toast once.
  Hunger 0 → speed ×0.7, no regen, **no starvation damage** (kids'
  game; night is the danger, not the stomach).
- Eat: select food in hotbar → contextual **EAT** button (§10) →
  0.8s eat animation (hero hand to mouth), +points, count −1.
  | Food | Source | Restores |
  |---|---|---|
  | Berries | berry bush BREAK, forest; bush regrows 1 day | +2 |
  | Apple | leaves 20%, village chest | +3 |
  | Bread | village/forest-cave chest; craft 3 Wheat (Should) | +6 |
- Food must be findable before first night without crafting: spawn →
  village chest bread + forest berries are both < 60s walk. QA checks.

## 6. Quests (7, sequential card, auto-detected)

Quest card top-right under icon buttons, collapsed to one line;
tap to expand. One active quest at a time, in order; completing one
toasts + chime + small reward, next appears. Counters persist in save.
Creative mode: card hidden.

| # | Quest text | Detection (exact) | Reward |
|---|---|---|---|
| 1 | "Punch 5 logs" | counter: Log blocks broken ≥5 | 2 Berries |
| 2 | "Craft a Wooden Pickaxe" | flag: recipe crafted once | 4 Torch |
| 3 | "Make a home: place a Bed and 4 Torches" | flags: Bed placed ≥1 AND Torch placed ≥4 (anywhere) | 1 Bread |
| 4 | "Survive your first night" | flag: night→morning transition while alive (sleeping counts) | full hunger |
| 5 | "Mine 3 Coal in a cave" | counter: Coal items gained while y≤4 ≥3 | 2 Apple |
| 6 | "Visit the Snow Hill and the Desert" | flags: player enters x≤18,z≤16 AND x≥44,z≥42 | 1 Bread |
| 7 | "Survive 3 nights" | counter: nights survived ≥3 (quest 4's night counts) | "Village Hero" badge on card + 3 Bread |

After 7: card shows "Free build! Survive Night N" with night counter.
No branching, no quest-givers, no fail state (ponytail).

## 7. Tools + crafting-lite

Craft panel (CRAFT button, §10): recipe list, tap recipe if materials
met → item into hotbar/bag, materials deducted. No grid, no table
block, craft anywhere. Locked recipes show greyed with missing items.

| Recipe | Cost | Notes |
|---|---|---|
| Planks ×4 | 1 Log | |
| Stick ×4 | 2 Planks | |
| Torch ×4 | 1 Stick + 1 Coal | before coal: 1 Stick + 1 Log → Torch ×2 (so night 1 is survivable pre-cave) |
| Wooden Pickaxe | 3 Planks + 2 Stick | mines Stone/Coal |
| Wooden Axe | 3 Planks + 2 Stick | logs/leaves break 2× fast |
| Stone Pickaxe | 3 Stone + 2 Stick | mines Iron |
| Stone Sword | 2 Stone + 1 Stick | mob damage 2 (fist = 1) |
| Iron Pickaxe | 3 Iron + 2 Stick | mines Gold; everything 2× fast |
| Iron Sword | 2 Iron + 1 Stick | mob damage 3 |
| Bed | 3 Wool + 3 Planks | wool: shear sheep (§9) |
| Chest | 8 Planks | |
| Glass ×2 | 2 Sand + 1 Coal | smelting-lite, no furnace block |
| Brick ×2 | 2 Stone + 1 Coal | |
| Bread | 3 Wheat (Should) | |

Break times: hand 0.6s soft (dirt/sand/leaves/snow), 1.2s log/planks,
stone/ore hand = unbreakable-with-hint; correct tool halves time.
Hold BREAK to keep breaking (existing 260ms repeat becomes
progress-crack overlay + break on complete — same button).
Tools don't wear out. *Ponytail:* durability adds repair UI + frustration,
zero fun at this scale. Cut permanently unless the project owner asks.

## 8. Torch / bed / chest rules

- **Torch:** place on top of a block or on a wall side (existing place
  targeting). Emissive sprite/block + pooled point light: only the
  6 nearest torches get real lights, rest fake-glow (perf, §12).
  Light radius ≈ 6 blocks. **Walkers/Crawlers will not spawn within
  6 blocks of a lit torch/lamp** and path around lit ground if a dark
  route exists (simple: steering away from light centres). Rain
  (Should) does not put torches out.
- **Bed:** place on flat ground, occupies 1 block (headboard visual).
  USE at night (or dusk) → fade to black 1s, wake at morning, day+1,
  hunger −2, hearts +2, Walkers cleared, respawn point = bed.
  USE by day → toast "You can sleep at night." If a Walker is within
  8 blocks → toast "Too dangerous to sleep!" Death respawn: last bed
  used, else village spawn (30,38). Sleeping counts for quests 4/7.
- **Chest:** USE → panel with 12 slots + your bag list; tap item to
  move one stack each way; close with ✕. Contents saved per chest
  position. Breaking a chest drops contents as pickups (simple:
  auto-transfer to bag if space, else toast "Bag full!" and chest
  stays). Village chests are lootable once; contents persist after.

## 9. Mobs

Caps (perf): day animals ≤8 alive, night mobs ≤6, bats ≤3. Spawn
outside 12-block player radius, despawn at dawn / beyond 40 blocks.

| Mob | When/where | Behaviour | HP / damage | Drop / interact |
|---|---|---|---|---|
| Meadow Pig | day, plains/forest | wander, graze (head bob), flee 3s if hit | 4 HP, harmless | none (no meat — food loop is fruit/bread) |
| Woolly Sheep | day, plains | wander, follow player holding Wheat/Apple within 6 | 4 HP | BREAK tap = shear → 1 Wool, sheep looks shorn, regrows in 1 day; no kill needed |
| Hen | day, village/plains | peck-wander, flutter-hop | 2 HP | none; ambient cluck hook |
| Butterfly / Bird | day, everywhere | decor flight paths, no collision | — | ambience only |
| **Night Walker** (existing) | night, dark ground | walks to player, melee hit (existing), avoids torch light | 6 HP, 1 heart/hit, 1.6s player invuln (existing) | Moon Shard (Should) else nothing |
| Cave Crawler | night + caves always | faster (2.2 vs Walker 1.55), climbs 1-block steps and walls up to 3 high (step-up assist), lunges from 3 blocks | 4 HP, ½ heart/hit, faster hits | 1 Stick? no — nothing; it's the cave tax |
| Glow Bat | caves | flutter around chamber, glow dots, flees light/player | 1 HP | none; marks "cave here" |
| Fireflies | night, forest/lake | decor points drifting | — | ambience only |

Hit mobs with BREAK while aiming at them (existing crosshair ray);
sword in selected slot = sword damage + swing arc. Animals never
attack. Walker count scales §11. No mob breaks blocks, ever.

## 10. Controls layout (existing landscape, extended minimally)

```
┌──────────────────────────────────────────────────────────────┐
│ [minimap] ♥♥♥♥♥  Day 1 ☀        [quest card]  [📷][↺][🔊] │
│           🍗🍗🍗🍗🍗              "Punch 5 logs 2/5"          │
│                                                              │
│                        + crosshair                           │
│              (hero centre, view clear)        [USE/EAT]*     │
│  ( joystick )                                [⛏ BREAK]       │
│                                              [🧱 PLACE]      │
│        [hotbar ×9 bottom-centre]             [🪽 FLY]†       │
│                                              [⬆ JUMP]       │
└──────────────────────────────────────────────────────────────┘
 * USE/EAT appears only when relevant (food selected / facing bed
   or chest). † FLY (+DOWN) Creative only; in Survival that slot is
   [🎒 BAG] opening bag+craft tabs. CRAFT is a tab inside BAG panel,
   not another floating button. Portrait: existing rotate hint.
```

- Keep every existing position/size rule; new elements only in
  top-right (quest, sound) and the contextual USE slot above BREAK.
- Bag panel: full-height right sheet, tabs "Bag | Craft", big tap
  targets, ✕ top-right; game pauses while open (single-player).
- Desktop keys stay + add: E = use/eat, B = bag, 1–9 select slot.
- Hotbar slot shows icon + count (Survival) or ∞ (Creative); selected
  slot = existing highlight; hero hand shows held item (existing).

## 11. Tutorial (first 30 seconds, teach by doing) + difficulty

Start card: title, mode choice (Survival / Creative), outfit 3 colours,
Play. Then contextual toasts, one at a time, each waits for the action:

| t≈ | Prompt | Done when |
|---|---|---|
| 0s | "Drag the joystick to walk" (joystick pulses) | moved 3 blocks |
| ~5s | "Drag the screen to look around" | yaw changed >40° |
| ~10s | "Aim at a tree and hold ⛏ BREAK" (nearest tree highlighted) | 1 Log gained → Quest 1 starts |
| ~18s | "Tap a hotbar slot, then 🧱 PLACE a block" | 1 block placed |
| ~25s | "Open 🎒 BAG to craft. Night falls soon — find the village!" + village marker arrow on minimap edge | bag opened once, or 20s pass |
| dusk | "Night is coming! Get inside and place torches" | first night survived/slept |

Skip: small "Skip" on each prompt; prompts never repeat after done
(saved flags). No walls of text, no forced camera moves.

**Difficulty curve** (Survival): Night 1: 3 Walkers, speed 1.4.
Night 2: 4 Walkers + 1 Crawler. Night 3+: 5 Walkers + 2 Crawlers,
Walker speed 1.55, cap 6 total. From Night 5: +1 Walker HP (7).
Hunger drain constant. Death: respawn at bed/spawn, keep inventory,
lose nothing but position (forgiving; hardcore is Later/never).
Creative: no difficulty, by design.

## 12. Systems notes for builder (G3) — budget, not design drift

- **Save v3** (`block-builder-v3`): world is deterministic, so save
  only: mode, outfit, player pos/hearts/hunger, day/cycle, inventory,
  bag, chest contents by position, quest state, tutorial flags,
  **edit diff** `{ "x,y,z": type }` for every block changed from gen.
  Old v2 save (28×28) cannot migrate to 64×64: on first v3 load show
  "New bigger world! Your old island stays in the old version." and
  start fresh. Never silently delete.
- **Rendering:** instanced meshes per block type (existing approach),
  only surface/exposed blocks instanced; rebuild per 16×16 chunk on
  edit, not whole world. Fog 40→85 hides far edge; minimap 64 cells.
- **Lights:** sun + hemi + ≤6 pooled torch point-lights. No shadows
  from torches. Shadow map stays 1024, camera box follows player.
- **Perf gate (QA):** ≥30fps walking village→lake on the project owner's phone
  class; mob/light caps above; decor (flowers/fireflies) as points/
  sprites, never individual meshes with shadows.
- Single HTML, Three.js CDN only, no telemetry/other network (workflow).

## 13. English-only UI text (complete list — builder uses verbatim)

Start card: "Block Builder" · "Build, explore and survive in a little
block world!" · "Survival" / "Creative" · "Pick your outfit" ·
"▶ Play" · "Best in landscape — rotate your phone sideways."
HUD: "Day N" · "Day N · Night" · "Creative · Unlimited blocks" ·
quest texts §6 · "Free build! Survive Night N".
Buttons: JUMP / BREAK / PLACE / FLY / DOWN / BAG / USE / EAT.
Panels: "Bag" · "Craft" · "Chest" · "Close" · "You need: …".
Toasts: "Morning! Day N" · "Night has fallen — the Night Walkers are
coming!" · "The Night Walker hit you! N hearts left" · "The Night
Walker caught you! Back to spawn." · "You are hungry — eat something!"
· "Too dangerous to sleep!" · "You can sleep at night." · "Bag full!"
· "You need a pickaxe for this!" · "Quest complete!" · "New world
created!" · tutorial prompts §11 · item/block names §4/§7.
Reset: "Reset the whole world? Your buildings will be erased."
No other language anywhere in UI, guide, or toasts. (Emoji icons OK.)

## 14. QA acceptance (G4 checks this brief, not vibes)

- [ ] All §1 non-negotiables present; centre view clear in landscape.
- [ ] Every §3 zone reachable on foot; village→snow, village→desert,
      village→lake each < 90s walk; bridge + both cave entrances findable.
- [ ] Food reachable before first night; bed sleep + chest + torch
      light/spawn rules behave as §8; quests 1–7 each completable.
- [ ] Save/reload mid-night restores edits, inventory, quests, chests.
- [ ] English-only UI; original names/assets; perf gate §12.
