# Block Builder OG Upgrade — Systems Spec (Backend/Systems)

Role: Backend/Systems Developer. Status: for Lead approval, G3 build input.
Companion: `DESIGN.md` (gameplay/zones/quests — this file does not redesign
them; where numbers differ from DESIGN §8/§12 they are flagged ⚠️ for Lead).
Current game: `site/block-builder/index.html` — 28×28, `Map` world with
`"x,y,z"` string keys, whole-world `InstancedMesh`-per-type rebuild on every
edit, full-world JSON save under `block-builder-v2`, pixel-ratio cap 1.5,
1024 shadow map, 70 individual particle meshes.

Hard constraints (WORKFLOW.md): single HTML file, Three.js from cdnjs only
(pinned 0.158.0, as now), no server, no telemetry, no other network.
Save is on-device only. Accounts / leaderboard / multiplayer / premium are
app-stage, later, with the project owner's OK — **nothing in this spec fakes a backend**
(no fake login, no fake leaderboard, no placeholder cloud save).

Target: 64×64 world, smooth on a low-end phone (the project owner's phone class),
landscape-first, English UI.

---

## 1. World data model

### 1.1 Dimensions

| Constant | Value | Why |
|---|---|---|
| `W`, `D` | 64, 64 | DESIGN §3 map |
| `H` | 32 (y 0–31) | Terrain h ≤ 16 (mountain peak), trees to ~y21, village roofs ~y11; leaves ~15 blocks of build headroom above plains (h 5–6) and room for a tower. Place ceiling y ≤ 30. |
| `WATER_Y` | 3.32 | Unchanged from current game; river/lake bed h=2, banks h=3–4 (DESIGN §3.1) |
| Cell count | 64×64×32 = **131,072** | 128 KiB as `Uint8Array` |

Height convention (DESIGN §3): `h` = y of top solid block; its top face is
at `y = h+1`. Plains h≈5–6, snow peak h→13, mountain peak h→16, caves
floor y≈1–2, bedrock y=0 (unbreakable).

### 1.2 Storage — typed arrays, no Map, no string keys

```js
const blocks     = new Uint8Array(W*H*D);   // live world, block id per cell
const baseBlocks = new Uint8Array(W*H*D);   // as-generated world (for diff, §8)
const heightmap  = new Uint8Array(W*D);     // topY per column = highest solid y + 1 (0 = none)
const biome      = new Uint8Array(W*D);     // biome id per column (minimap/spawn/decor; regen, never saved)
const edits      = new Map();               // idx -> block id, only where live != base (§8)
const torchDir   = new Map();               // idx -> 0 floor | 1..4 wall facing (torches only)
const torchSet   = new Set();               // idx of every torch (light pool, walker-spawn check)
const chestData  = new Map();               // idx -> 12-slot array, only chests opened/modified (§8.4)
const regrow     = new Map();               // idx -> game-day float when bush/wheat/sheep regrows
```

Index math (W=D=64, so shifts work and neighbour offsets are constants):

```js
const idx = (x,y,z) => (y<<12) | (z<<6) | x;        // y*4096 + z*64 + x
// neighbours: ±1 (x), ±64 (z), ±4096 (y) — but x/z neighbours must bounds-check
// the coordinate first, or x=63 +1 wraps into the next row.
function getB(x,y,z){
  if(x<0||x>=64||z<0||z>=64||y<0||y>=32) return 0;
  return blocks[(y<<12)|(z<<6)|x];
}
```

This replaces the current `Map` + `"x,y,z"` string keys: collision, raycast
DDA, mob grounding and chunk rebuild all become O(1) array reads with zero
allocation. That is the single biggest CPU win of the upgrade — the current
`collides()` builds strings and an array every axis-move, every frame.

`setB(x,y,z,t)` is the **only** write path. It must, in one place:
1. write `blocks[i] = t`;
2. update `edits`: if `t === baseBlocks[i]` delete the entry, else set it
   (so breaking a block and replacing the same type leaves no diff);
3. update `heightmap` for that column (rescan that column top-down, ≤32 reads);
4. update `torchSet`/`torchDir` if old or new type is Torch;
5. mark affected chunks dirty (§4.3);
6. if the column had a flower/tuft decor instance and the new top block is
   not Grass, zero-scale that decor instance (§4.6);
7. call `saveSoon()` (§9).

Generation writes `baseBlocks` first, then `blocks.set(baseBlocks)`, then
saved edits are applied through a load path that does not re-dirty-save.

Memory: `blocks` + `baseBlocks` = 256 KiB, heightmap+biome = 8 KiB.
Instance buffers ≤ ~1 MiB (§10). Total world-state RAM well under 2 MiB —
keeping `baseBlocks` in RAM is what makes O(1) diff maintenance possible;
do not "optimise" it away.

### 1.3 Block ids

Ids 1–9 are **unchanged from v2** (same order as current `TYPES`), so
textures/materials/held-block code carries over. New ids append only.
Ids must stay < 64 (save packing, §8.2); reserve 22–63 for future blocks.

| Id | Block | Solid | Occludes neighbours | Casts shadow | Notes |
|---|---|---|---|---|---|
| 0 | Air | – | no | – | |
| 1 | Grass | yes | yes | yes | drops Dirt (Survival) |
| 2 | Dirt | yes | yes | yes | |
| 3 | Stone | yes | yes | yes | pickaxe-gated |
| 4 | Log | yes | yes | yes | |
| 5 | Planks | yes | yes | yes | |
| 6 | Leaves | yes | **yes** (perf: hides trunk/interior leaf faces) | yes | 20% Apple drop |
| 7 | Sand | yes | yes | yes | |
| 8 | Glass | yes | no | no | transparent, `depthWrite:false` (as now) |
| 9 | Brick | yes | yes | yes | |
| 10 | Snow | yes | yes | yes | new |
| 11 | Torch | **no** | no | no | new; scaled instance + glow (§4.5, §6) |
| 12 | Bed | yes | no | yes | new; 1 cell, scaled instance (1×0.55×1) |
| 13 | Chest | yes | no | yes | new; 0.85-scale instance; contents in `chestData` |
| 14 | Coal Ore | yes | yes | yes | new |
| 15 | Iron Ore | yes | yes | yes | new |
| 16 | Gold Ore | yes | yes | yes | new; cave-only |
| 17 | Cactus | yes | no | yes | desert dressing; touch damage (DESIGN §3.1); not placeable |
| 18 | Berry Bush | no | no | no | forest dressing; break → Berries, regrows (§1.2 `regrow`); not placeable |
| 19 | Wheat | no | no | no | village farm (Should); not placeable |
| 20 | Bedrock | yes | yes | yes | y=0 layer; unbreakable, distinct texture from Stone |
| 21 | Path | yes | yes | yes | reserved — only if Art asks (DESIGN §3.3); else village paths are Dirt |

Per-type data lives in one table the builder extends from current `TYPES`:

```js
{id, name, solid, occludes, castShadow, scale:[sx,sy,sz], yOff,
 hard /* seconds by hand, Infinity = tool-gated */, tool /* 'pickaxe'|'axe'|null */,
 tier /* min tool tier */, drop /* item id */, dropChance}
```

Indicative hardness (DESIGN §7 owns feel; systems needs the shape):
Dirt/Sand/Snow 0.4s · Leaves/Bush/Wheat 0.25s · Log/Planks 0.9s (Axe 0.45s) ·
Stone 1.6s pickaxe-only · Coal 1.8s · Iron 2.2s tier-2 · Gold 2.6s tier-3 ·
Glass 0.3s · Brick 1.4s pickaxe. Hold-to-break accumulates progress on the
targeted cell and resets when the target cell changes; wrong tool on a gated
block = no progress + hint toast (DESIGN §4). Creative mode: instant break,
as now. Tools never wear out (DESIGN §7) — so no durability field anywhere.

Items (non-block: Stick, Coal, Iron, Gold, Wool, Wheat, Apple, Bread,
Berries, Moon Shard, 6 tools) use **string ids** (`"stick"`, `"wood_pickaxe"`,
`"apple"`…). Placeable blocks are items too, id = lowercase block name
(`"grass"`, `"planks"`, `"torch"`…). One namespace, readable saves, no
second id table to keep in sync.

---

## 2. Generation & determinism

The world is a **pure function of a fixed seed + gen version**. Same seed +
same `GEN_VERSION` ⇒ byte-identical `baseBlocks` on every load, on every
phone. This is what makes diff-saving (§8) correct, and it makes QA
screenshots/repro steps meaningful.

- `SEED = 20261220` (fixed for this release), `GEN_VERSION = 1`.
  A random-seed "new world" is deliberately **not** in this release: the
  village, caves, river and spawn are hand-placed (DESIGN §3), and a random
  seed would need placement guarantees we cannot QA. Seed is still stored
  in the save so a future random world needs no format change.
- RNG: keep the existing LCG shape or use mulberry32 — either is fine, but
  **separate streams per system**, derived as `rng(SEED ^ STREAM_CONST)`:
  terrain scatter, trees, decor, ores, cacti. Adding a tree must never
  shift ore placement. Streams are consumed in fixed x-then-z iteration
  order only.
- Ore sprinkle (coal y≤4 1.5%, iron y≤2 0.7% — DESIGN §3.2) uses a
  **position hash**, not a stream, so it is order-independent:
  `hash3(x,y,z,SEED)` → [0,1). Hand-placed cave veins override after.
- Zone height/surface rules, village, caves, river, lake, bridge, lamps:
  implemented per DESIGN §3 priority order
  (water > village flatten > paths > desert > snow-by-height >
  mountain rock > forest/plains). All hand-placed structures are literal
  coordinate tables in code — deterministic by construction.
- Scatter (trees/bushes/flowers/cacti) uses the seeded stream plus the
  DESIGN exclusion test: never on village/paths/river/lake, spawn 3×3,
  or another tree's 3×3.
- **No `Math.random()` anywhere in generation.** (Particles, mob wander
  targets and ambient critters may use it — they are not saved.)
  QA check: `grep` the gen section; and compare `__BB_STATS.baseHash`
  (§11) across two fresh loads — must be identical.
- Generation cost: one pass over 131,072 cells + scatter. Budget ≤ 60 ms
  on a low-end phone, synchronous before the Play card is dismissed.
  No Web Worker: single-file inline workers add complexity the budget
  does not justify (ponytail).

Spawn: (30, topY, 38) facing north to the village (DESIGN §3.1), with the
existing unsafe-position guard (out of bounds / in water / buried ⇒ respawn)
kept and re-pointed at the new spawn.

---

## 3. Rendering strategy — chunked instancing

### 3.1 Chunk layout

- Chunk = **16×16 columns, full height** (16×32×16 = 8,192 cells).
  World = 4×4 = **16 chunks**. `cx = x>>4`, `cz = z>>4`, `chunk = cz*4+cx`.
- Each chunk owns one `InstancedMesh` **per block type present** in its
  exposed set (existing per-type approach, now per chunk). A biome-homogeneous
  chunk typically has 4–7 types; the village chunk up to ~11.
- Why 16 and not 32: a 32×32 chunk rebuild scans 32,768 cells and spikes
  2–4 ms on a low-end phone on every break (break repeats every 260 ms
  while held — a visible hitch rhythm). Why not 8: 64 chunks × ~5 types =
  ~320 meshes, draw-call bound. 16 is the balance point; §10 budgets both sides.

### 3.2 Exposed-only instancing (as now, tightened)

A non-air cell gets an instance iff at least one of its 6 neighbours is
**not occluding** (§1.3) and not the same transparent type (glass-against-
glass stays hidden, as now). Out-of-world neighbours count as non-occluding
(world edge faces render; the sea border + fog cover the rest).
Underground cave walls are exposed to cave air and therefore instanced —
that is correct (the player walks in) and already counted in §10.

Expected fresh-world exposed instances: surface tops 4,096 + slope/cliff
sides ~1,500 + trees (leaves/trunks, ~56 trees) ~1,550 + village ~500 +
cave walls/veins ~700 + cacti/bushes/wheat ~80 ≈ **8,400**.
Budget: **≤ 9,500 fresh, hard cap 11,000** (§10). If generation tuning
pushes past 9,500, cut scatter density — do not raise the cap silently.

### 3.3 Rebuild on edit — dirty chunks only, never the world

- `setB` marks dirty: the edited cell's chunk, plus the neighbouring chunk
  if the cell is on a chunk border (`x%16==0` or `==15`, same for z) —
  because exposure of cells across the border changed. Worst case is a
  chunk-corner edit: **3 chunks** (self + x-neighbour + z-neighbour; the
  diagonal chunk's cells have no orthogonal neighbour in the edited cell,
  so it is never dirtied). Typical edit: 1 chunk.
- Dirty chunks rebuild **once per frame, before render**, coalescing all
  edits since last frame (held-break at 260 ms repeat ⇒ at most 1 rebuild
  round per break). Synchronous rebuild — no hole-flash frame, no async queue.
- Rebuild of one chunk = scan its 8,192 cells; for each non-air cell, 6
  neighbour reads; write one matrix per exposed cell into that type's mesh.
  Solid cells per chunk ≈ 16×16×~7 ≈ 1,800, so ~11k neighbour reads +
  ~525 matrix writes. Budget: **≤ 2 ms average, ≤ 4 ms p95** per chunk on
  the project owner's phone class; worst-case 3-chunk corner edit ≤ 6 ms, once.
  (Desktop will measure ~0.2–0.5 ms; QA must measure on phone-class
  hardware or throttled CPU, not desktop — see §11.)
- **Reuse meshes, never dispose/recreate per edit** (current code disposes
  and recreates every mesh on every break — GC churn). Each chunk-type mesh
  is created once with capacity = max(64, exposed × 1.25); rebuild sets
  `mesh.count = n` and rewrites matrices in place. If `n` exceeds capacity,
  grow ×2 (rare: heavy building in one chunk). `instanceMatrix.setUsage(
  THREE.DynamicDrawUsage)`. A type that drops to 0 in a chunk keeps its
  mesh with `count = 0` (three.js skips the draw) rather than being removed.
- Matrix writes: translation + per-type scale only (no rotation except
  wall-torch offset). Write the 16 floats directly into
  `instanceMatrix.array` — do not allocate `Matrix4`/`Vector3` per instance
  in the rebuild loop. Zero allocation in rebuild is a QA-checkable rule.
- Frustum culling: set each mesh's `boundingSphere` manually after rebuild
  from the chunk's actual exposed y-range:
  centre `(cx*16+8, (minY+maxY)/2, cz*16+8)`,
  radius `sqrt(8² + 8² + ((maxY-minY)/2)²)`. Do **not** mutate the shared
  box geometry's bounding sphere, and do not rely on three.js computing it
  from instances every rebuild. QA check: no blocks pop out at screen edges
  when rotating at a chunk border.
- Glass meshes: `renderOrder` after opaque chunk meshes, `depthWrite:false`
  (as now). Water plane renders after glass.

### 3.4 What does not get instanced per chunk

- **Water**: one plane, extended past the 64×64 edge to the horizon
  (sea border, DESIGN §3.1), 1 draw call, existing bob animation.
- **Sky**: sun/moon balls + stars `Points`, re-centred on the player each
  frame (current stars are centred on the old 28×28 island — fix), `fog:false`.
- **Clouds**: current build is 9 groups × 3–5 meshes ≈ 36 draw calls.
  Replace with **one `InstancedMesh`** of ~40 slabs, drift by rewriting
  matrices (40 writes/frame) or by moving the whole mesh and wrapping.
  1 draw call, no shadows.

### 3.5 Textures / materials

- Keep canvas-drawn 64×64 pixel textures (original art, no copied assets).
  New types (Snow, Torch, Bed, Chest, ores, Cactus, Bush, Wheat, Bedrock)
  get painters in the same style. Cap: **≤ 24 textures**, all 64×64.
- Change `minFilter` from `NearestFilter` to `LinearMipmapLinearFilter`
  (keep `NearestFilter` mag): at 64-block view distances, nearest-min
  shimmers badly and thrashes texture cache; mipmaps are free (64 is POT).
  `anisotropy = min(4, renderer.capabilities.getMaxAnisotropy())`.
- `MeshLambertMaterial` everywhere (as now). No `MeshStandardMaterial`,
  no post-processing, no tone-mapping changes — fill-rate is the budget.

### 3.6 Decor (flowers / grass tufts / lily pads)

One `InstancedMesh` pair (stems + heads, as now), capacity 256, seeded
scatter on Grass tops. Column→instance index map so `setB` can zero-scale
a tuft whose grass was broken (§1.2). No shadows. Lily pads: ≤ 6 flat
instances in the same system or one small mesh — never individual meshes
per flower.

---

## 4. Fog, render distance, LOD, auto-quality

| Setting | Day | Night | Notes |
|---|---|---|---|
| Fog near → far | **34 → 68** ⚠️ | 22 → 52 | Lerp with daylight factor (existing sky lerp drives it) |
| Camera far | 180 | 180 | Sun/moon/stars sit inside this |
| Chunk distance-cull | hide chunk if nearest AABB point > fogFar + 6 from camera | same | Checked every 0.25 s, not per frame |
| Decor visibility | whole decor mesh hidden if camera > 40 from world centre… in practice always on; per-instance LOD is not worth it at 256 instances | same | |
| Mob AI tick | full rate ≤ 20 blocks; half rate (staggered by index parity) 20–40; despawn > 40 (DESIGN §9) | same | |
| Minimap | redraw from offscreen (§7) every 0.18 s | same | |

⚠️ DESIGN §12 says fog 40→85. At 85 the far corner (~45 blocks from centre,
~90 corner-to-corner) is essentially unfogged, every chunk always draws,
and the world edge reads as a hard cliff against the sea. 34→68 keeps
mountains/village readable from spawn, softens the edge, and lets the
distance cull actually cull corner chunks. Lead/Art to confirm; if Art
wants the clearer look, 40→76 is the furthest systems signs off without
re-measuring §10.

There is **no geometry LOD** and none is needed: at 64×64 with exposed-only
instancing the whole world is ~8.4k cubes. Fog + frustum + distance cull
are the LOD system. Do not build a mesh-LOD pipeline (ponytail).

**Auto-quality ladder** (downgrade-only within a session, no oscillation):
sample frame time EMA over 3 s windows while playing;
1. pixel ratio 1.5 → 1.25 → 1.0 (cap 1.5 stays the ceiling, as now);
2. shadow map 1024 → 512 (dispose + recreate map);
3. shadows off (`sun.castShadow = false`).
Step down when EMA fps < 45 for a full window; never step back up
mid-session. Manual override is a settings toggle (§8.5), default Auto.
Antialias stays on; pixel-ratio steps are the cheaper lever on low-end GPUs.

---

## 5. Lights & shadows budget

| Light | Count | Shadows | Notes |
|---|---|---|---|
| Hemisphere (sky/ground) | 1 | – | existing; intensity by daylight + cave factor |
| Directional (sun/moon) | 1 | **1024 map**, ortho box ±20 around player, follows player snapped to shadow-texel grid (no shimmer) | existing box is ±24 for a 28-world; ±20 at 1024 keeps texel density on a 64-world |
| Point (torch/lamp pool) | **4 pooled** ⚠️ | **never** | see below |
| **Total** | **6 lights in shader** | 1 shadow pass | hard cap; adding a 7th light needs Lead + re-measure |

⚠️ DESIGN §8/§12 say ≤6 pooled torch lights. In three.js every light in the
scene is paid per-fragment on every Lambert surface, even at intensity 0 —
6 point lights on a low-end Mali/Adreno at pixel-ratio 1.5 is a real
fill-rate tax across the whole screen, all day, even with no torch near.
Systems spec: **pool of 4**, reassigned every 0.25 s to the 4 nearest
torches/lamps within 14 blocks of the player (distance 9, decay 2, warm
colour; unassigned pool lights sit at intensity 0 but stay in the scene so
the shader never recompiles mid-game). Every other torch gets fake glow:
one additive `Points` cloud (cap 256 nearest torches, refreshed 1 s) —
1 draw call, reads as glow at night/in caves. If Lead wants 6, the cost
must be measured on the project owner's phone first (§11), not assumed.

Cave darkness (DESIGN §3.2): `underground` factor = player y ≤ 4 and no
sky column above (heightmap at player column > player y + 2); lerp hemi/sun
intensity toward night values by that factor. No extra lights, no
per-block light propagation — that is a whole engine we are not building.

Torch placement orientation: floor torch upright; wall torch instance
offset toward its wall by 0.32 and tilted — encoded in `torchDir` (§1.2),
saved only for wall torches (§8.3). Walker/Crawler spawn exclusion
(6 blocks from a torch, DESIGN §8) iterates `torchSet` at spawn time only.

---

## 6. Mobs, ambient life, particles — caps

Caps are hard; spawners check before spawning. All mob parts share cached
geometries (keyed by dimensions) and cached materials (keyed by colour) —
current code creates a new geometry+material per box per mob; with 17 mobs
that is hundreds of GPU programs/buffers for identical boxes. Cache is
mandatory, not a nicety.

| System | Cap | Draw calls | Notes |
|---|---|---|---|
| Day animals (pig/sheep/hen) | ≤ 8 alive | ≤ 12 parts each | DESIGN §9; despawn at night/beyond 40 |
| Villagers (Should) | 3 | ≤ 12 parts each | village only, day only |
| Night Walkers + Cave Crawlers | ≤ 6 total (DESIGN §11 scaling) | ≤ 12 parts each | spawn > 12 from player, never within 6 of torch, never inside village box |
| Glow Bats | ≤ 3 | ≤ 6 parts each | caves only |
| Hero | 1 | ≤ 24 parts | existing build; outfit = material colour swap from 3-palette table, no extra meshes |
| Birds / butterflies | ≤ 5 / ≤ 6 | ≤ 3 parts each, no shadow | decor flight, no collision |
| Fireflies | ≤ 48 points | 1 (`Points`) | night, forest/lake |
| Rain (Should) | ≤ 700 points | 1 (`Points`) | recycled in a box around camera |
| Break/place particles | pool **160** | **1** (`InstancedMesh`) | replaces current 70 individual meshes; only active instances rewritten; burst = 14 (as now) |
| Torch glow | ≤ 256 points | 1 (`Points`, additive) | §5 |

Mob grounding uses `heightmap` O(1) (current `topY` scans 25 cells per mob
per frame — gone). Mob collision stays the existing simple model: ground
snap + step-up assist (Crawler climbs ≤ 3, DESIGN §9); no pathfinding —
steering + torch-avoidance only. No mob breaks blocks, ever.

---

## 7. Minimap

64×64 cells. Maintain an offscreen 64×64 canvas: one pixel per column,
colour from top block type (existing `MAP_COLORS` + new types) or water
blue if `heightmap ≤ WATER_Y`. On `setB`, repaint that one pixel. The
visible minimap draws the offscreen scaled up (image-smoothing off) +
player arrow + village marker, every 0.18 s as now. Cost per redraw:
1 `drawImage` + arrow, vs the current 28×28 `topY` scans — and it stays
flat when the world grows. Cave/underground: minimap keeps showing surface
(it is a map, not an X-ray).

---

## 8. Save format v3 (`block-builder-v3`)

### 8.1 Diff, not full world — and why

Full world = 131,072 bytes → base64 ≈ 175 KB of localStorage string, written
on every autosave. Diff = only cells where live ≠ generated. Because
generation is deterministic (§2), diff is exact, and it is smaller by
orders of magnitude for every realistic play pattern:

| Play pattern | Edits | Diff size (packed, §8.2) | Whole save |
|---|---|---|---|
| Fresh world | 0 | 0 | ~0.6 KB |
| A few sessions (house, some mining) | ~2,000 | ~8 KB | ~9 KB |
| Heavy builder | 20,000 | ~80 KB | ~82 KB |
| Extreme (flatten a biome) | 100,000 | ~400 KB | ~402 KB |

localStorage quota is ~5 MB/origin on Chrome Android; even the extreme case
is < 10% of quota. Diff also autosaves faster (pack cost ∝ edits, §9).

### 8.2 Edit packing

Cell index < 131,072 (17 bits); block id < 64 (6 bits). One edit packs into
3 bytes: `v = (idx << 6) | type` (23 bits), stored big-endian. The byte
array is base64-encoded (chunked `btoa` or manual table — do not spread a
100k array into `String.fromCharCode(...)`, it stack-overflows).
4 base64 chars per edit. Decode validates: length % 3 == 0 after decode,
every `idx` in range, every `type` a known id — invalid entries are
skipped, never fatal.

### 8.3 Schema

```jsonc
{
  "v": 3,
  "gen": 1,                 // GEN_VERSION the diff was made against
  "seed": 20261220,
  "mode": "survival",       // or "creative" — one shared world, mode is a rules switch
  "edits": "<base64>",      // §8.2; includes placed torches/beds/chests, mined ores, everything
  "torchDirs": {"12345": 2},// wall torches only; floor torches omitted (usually {})
  "player": {
    "x": 30.5, "y": 7.0, "z": 38.5, "yaw": 3.14, "pitch": -0.18,
    "fly": false, "thirdPerson": true, "outfit": 0,   // outfit 0..2
    "respawn": [30.5, 7.0, 38.5]                      // last bed used, else spawn
  },
  "vitals": { "hearts": 5, "hunger": 10 },            // hearts 0..5 (0.5 steps), hunger 0..10 (DESIGN §5)
  "inv": { "log": 12, "planks": 8, "apple": 2, "wood_pickaxe": 1 },
  "hotbar": ["grass","dirt","log",null,null,null,null,null,null], // 9 item ids; counts live in inv only
  "selected": 0,                                       // hotbar slot index
  "time": { "day": 1, "cycleT": 14.0 },                // cycleT seconds into 180s cycle (DESIGN §1)
  "quests": { "index": 0, "counters": {"logs":0,"bedPlaced":0,"torchesPlaced":0,"coalInCave":0,"nights":0} },
  "chests": { "54321": [["bread",3],null, /* …12 slots… */] },  // only opened/modified chests, keyed by cell idx
  "regrow": { "23456": 4.5 },                          // idx -> game-day float; usually {}
  "tutorial": 0,                                       // bitmask of completed prompts (DESIGN §11)
  "settings": { "music": true, "sound": true, "quality": "auto" },
  "savedAt": 1766000000000
}
```

Rules:
- **Inventory**: counts live only in `inv` (item id → count, cap 999;
  tools 0/1). Hotbar is 9 references into `inv` — never duplicate counts,
  so bag/hotbar/chest transfers cannot desync. Creative mode ignores
  counts (∞ display) but the same structure is saved, so switching modes
  loses nothing.
- **Quests**: sequential (DESIGN §6), so save is just `index` + the
  counters the active/future quests read. Reward claimed ⇔ index advanced;
  no per-quest state objects.
- **Chests**: village/cave chest contents are generation data; a chest
  enters `chests` only when opened/modified, with its full 12 slots.
  Breaking a chest auto-transfers contents to `inv` (DESIGN §8) and
  deletes its entry. A player-placed chest starts empty and is saved the
  same way once used.
- **Hunger/hearts timers** (drain/regen accumulators) are not saved;
  they restart on load. Nobody can tell, and it keeps the schema honest.
- **Mobs, particles, rain, dropped items** are not saved. Animals/walkers
  respawn by the normal rules; night state is re-derived from `cycleT`
  (if loaded at night, walkers spawn by the normal night rule, outside
  the 12-block radius — never on top of the player).
- Unknown fields on load are ignored; missing fields take defaults;
  every number is clamped to its legal range (hearts, hunger, day ≥ 1,
  cycleT ∈ [0,180), outfit 0..2, player pos inside world). A hand-edited
  or half-written save must degrade to "mostly my world", never a crash.

### 8.4 Corruption & quota handling

- Load: `try { parse + validate } catch` → on failure, copy the raw string
  to `block-builder-v3-corrupt` (best effort, for possible manual rescue),
  start a fresh world, toast in English: "Save was damaged — started a new
  world." Never crash, never silently wipe without the backup copy.
- `gen` mismatch (future generation change): the diff no longer refers to
  the same base world. Treat like DESIGN's v2 rule: keep the old key
  untouched, start fresh under the new gen, tell the player. Never apply a
  diff to a different base and hope.
- Save: `try { setItem } catch (quota)`. On quota failure: retry once
  (transient failures happen); if it still fails, set a `saveFailed` flag,
  toast **once** per session — "Storage full — progress may not save." —
  keep playing, and keep retrying on the normal autosave cadence (edits
  may shrink). Do not delete the v2 save or the corrupt-backup to make
  room without the project owner's say-so; they are his data.
- All `localStorage` access is wrapped — it can throw on access itself
  (private mode, disabled storage). Game must run save-less rather than die.

### 8.5 Migration from v2 — clean reset, justified

**v2 world does not migrate.** Reasons, in order of weight:
1. Different world: 28×28 island vs 64×64 zoned map with different terrain
   heights (v2 plains h≈5–8 on an island falloff; v3 has village plateau,
   river, caves at fixed coordinates). There is no coordinate mapping that
   puts a v2 house anywhere sensible — offset-importing it would strand it
   floating over a biome or buried in the village, and QA would own every
   weird case forever.
2. Different format: v2 is a full-world entry list; v3 is a diff against a
   generated base that did not exist in v2. Nothing to convert *from*.
3. Nothing else in v2 is worth carrying: hearts/day/selected are trivially
   restarted; there is no inventory/outfit/quest state in v2 to lose.

What we do instead (DESIGN §12, agreed): new key `block-builder-v3`;
**`block-builder-v2` is never read, never deleted** by the new build. On
first v3 load with a v2 save present, show once: "New bigger world! Your
old island stays in the old version." If the project owner ever rolls back to the old
file, his island is exactly as he left it. Lead: this is the one
user-visible loss in the upgrade — confirm the project owner has seen this line before
release, because "my house disappeared" must never be a surprise.

Reset button (existing ↺): confirm dialog → delete `block-builder-v3`
only → regenerate fresh world (same seed). V2 key untouched even then.

---

## 9. Autosave timing

| Trigger | Behaviour |
|---|---|
| Any `setB`, inventory/quest/vitals change | `saveSoon()`: debounce **800 ms**, coalescing bursts (held-break = 1 write per pause, not per block) |
| Periodic | every **10 s** while playing (position/time drift) — only if something changed since last write (dirty flag; position/time count as change while playing) |
| `visibilitychange` → hidden, `pagehide` | **immediate synchronous save** — this is the mobile-browser-kill path; `beforeunload` alone is not reliable on Android |
| Quest complete, day change, bed sleep, respawn, mode/outfit change | `saveSoon()` (800 ms debounce is fine; pagehide covers the rest) |

Save cost: pack edits (∝ edits; 20k edits ≈ 1–2 ms) + `JSON.stringify` +
`setItem`. Budget ≤ 5 ms at 20k edits; it runs at most ~1×/second in a
break burst and never inside the render loop's critical path more than
once. Current code saves every 6 s unconditionally plus 0.6 s debounce —
the shape is right; keep the shape, add pagehide, add the dirty flag.

---

## 10. Performance budget (QA-checkable numbers)

Measured on the project owner's phone class (low-end Android, landscape, pixel ratio
1.5 unless auto-quality stepped down), fresh world unless stated.
`renderer.info.render` is the source for calls/triangles (it includes the
shadow pass).

| # | Metric | Budget | How QA checks |
|---|---|---|---|
| 1 | Exposed block instances, fresh world | **≤ 9,500** (hard 11,000) | `__BB_STATS.instances` |
| 2 | Instances in any single chunk | ≤ 1,100 | `__BB_STATS.maxChunkInstances` |
| 3 | Block `InstancedMesh` count (all chunks) | ≤ 110 | `__BB_STATS.blockMeshes` |
| 4 | Draw calls, spawn view, day | **≤ 140** typical | `__BB_STATS.calls` |
| 5 | Draw calls, worst case (village, night, rain, 6 night mobs) | **≤ 200** | `__BB_STATS.calls` in that scene |
| 6 | Triangles/frame incl. shadow pass | **≤ 170k** | `__BB_STATS.triangles` |
| 7 | Chunk rebuild, 1 chunk | **≤ 2 ms avg, ≤ 4 ms p95** | `__BB_STATS.rebuildMsAvg/Max` after 50 breaks |
| 8 | Full-world rebuild on edit | **never happens** | code check: no rebuild-all call outside init/reset |
| 9 | Frame rate, walking village→lake | **≥ 50 fps avg, p95 frame ≤ 25 ms** at PR 1.5; ≥ 45 fps after auto-quality settles | `__BB_STATS.fps`, walk the route |
| 10 | Lights in scene | ≤ 6 total, ≤ 4 point, 1 shadow caster, map ≤ 1024 | code check + stats |
| 11 | Mob caps | §6 table, never exceeded | stats counters during night 3+ |
| 12 | Particle/rain/firefly/glow | 1 draw call each, caps §6 | code check |
| 13 | Save size, fresh / 2k edits | ≤ 1 KB / ≤ 12 KB | `__BB_STATS.saveBytes` |
| 14 | Save write cost at 20k edits | ≤ 5 ms | stats `saveMsMax` (synthetic edit test) |
| 15 | World gen + first build | ≤ 120 ms total, before Play | stats `genMs` |
| 16 | Instance buffer capacity (all chunk meshes) | ≤ 16k instances (~1 MiB) | stats |
| 17 | Textures | ≤ 24 × 64×64 | code check |
| 18 | Network | three.js cdnjs only; zero other requests | devtools/QA proxy check |

Fallback trigger (pre-agreed, so nobody debates mid-build): if #4/#6/#9
fail on the project owner's phone after auto-quality, the next step is merged
face-culled chunk geometry with a texture atlas (1 draw call per chunk,
~3–4× fewer triangles) — same data model, same chunk/dirty system, same
save format; only the mesh builder changes. It is **not** built now:
instancing is simpler, already proven in the current game, and budgeted
to pass.

---

## 11. QA hooks & systems test list

Expose a read-only stats object (no UI, no network, harmless in prod):

```js
window.__BB_STATS = { fps, calls, triangles, instances, maxChunkInstances,
  blockMeshes, chunksVisible, rebuildMsLast, rebuildMsAvg, rebuildMsMax,
  edits, saveBytes, saveMsMax, genMs, baseHash, mobs:{day,night,bats},
  pixelRatio, shadowsOn };
```

Updated 2×/second. `baseHash` = FNV-1a over `baseBlocks` at gen time.

Systems tests for the QA gate (in addition to DESIGN/layout checks):
1. **Determinism**: two fresh loads ⇒ identical `baseHash`; grep gen code
   for `Math.random` ⇒ none.
2. **Chunk borders**: break/place on a chunk edge and a chunk corner ⇒
   neighbour faces appear/disappear correctly, no see-through seams,
   ≤ 3 chunks rebuilt (stats), no edge pop-out when rotating.
3. **Cave edit**: break ore in cave, leave, reload ⇒ ore still gone,
   torch light pool follows player, glow points correct.
4. **Save round-trip**: build + inventory + quest progress + chest loot +
   bed respawn + outfit ⇒ close tab (pagehide path) ⇒ reopen ⇒ all intact,
   position/time/vitals restored, night load does not spawn walker on player.
5. **V2 present**: seed a `block-builder-v2` save ⇒ v3 starts fresh with
   the one-time message, v2 key byte-identical afterwards; reset button
   also leaves v2 untouched.
6. **Corrupt save**: truncate/garble `block-builder-v3` ⇒ game loads fresh
   world + toast + `block-builder-v3-corrupt` backup exists, no crash.
7. **Quota**: fill localStorage near quota ⇒ toast once, game keeps
   running, no crash, no deletion of v2/corrupt keys.
8. **Perf route**: walk spawn → village → lake → desert at day, and
   village at night 3 with rain ⇒ §10 #4/#5/#6/#9 within budget.
9. **Auto-quality**: CPU-throttle 4× ⇒ ladder steps down in order,
   never oscillates, game stays playable.
10. **Mode switch**: Survival ↔ Creative ⇒ world/inventory/quests intact,
    fly/hunger rules follow mode, save still loads.

---

## 12. Explicitly not building (ponytail)

- No server, accounts, cloud save, leaderboard, multiplayer, premium —
  app stage, the project owner's OK (WORKFLOW.md). No fake versions of any of them.
- No per-block light propagation, no mesh LOD pipeline, no Web Worker,
  no texture atlas (unless §10 fallback triggers), no random-seed worlds
  this release, no tool durability, no dropped-item entities on the ground
  (break → straight to inventory; chest break → auto-transfer).
- No save encryption/obfuscation: it is the player's own on-device save;
  validation (§8.3) is for robustness, not anti-cheat.

## 13. Open decisions for Lead

1. ⚠️ Fog 34→68 (systems) vs 40→85 (DESIGN §12) — §4.
2. ⚠️ Torch light pool 4 (systems) vs 6 (DESIGN §8/§12) — §5. Measure on
   the project owner's phone if 6 is wanted.
3. Confirm the project owner has seen the v2 clean-reset line before release — §8.5.
4. Path block (id 21): only if Art asks; else Dirt paths (DESIGN §3.3).
