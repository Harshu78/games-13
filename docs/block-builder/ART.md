# Block Builder — Art Direction (G2, OG upgrade)

Art Director brief for the 64×64 world in `WORKFLOW.md`. Builder implements
from this file; no game code is changed by it. Everything here fits the
existing stack: single HTML file, Three.js 0.158 CDN, `MeshLambertMaterial`,
canvas-drawn 16×16 pixel textures via the current `pixTex(seed, painter)`
(64×64 canvas, 4px cells, `NearestFilter`), `InstancedMesh` per block type,
pixel ratio capped at 1.5. Original names/assets only. UI text: English only.

**The one rule:** smaller phone version, same quality. Depth and atmosphere
come from colour, light and layering — never from post-processing, normal
maps, or extra shadow lights, which a low-end phone cannot afford.

---

## 0. Why it currently looks flat, and the fix in one page

Current build: flat `scene.background` colour, uniform random speckle in
every texture (all pixels same value range = paper noise), one white slab
cloud material, fog colour = sky colour, no horizon layer. Fix, in order:

1. **Gradient sky dome** (zenith → horizon → below-horizon), horizon colour
   drives fog. (§2)
2. **Horizon layers**: far sea disc + two mountain silhouette rings between
   world edge and sky. The world must never end against flat colour. (§2)
3. **3-value textures**: every texture has a dark cluster colour, a mid, and
   a light cluster colour, arranged in 2–4px blobs — not per-pixel confetti.
   Plus a 1px light top edge / dark bottom edge baked into side textures.
   (§5)
4. **Face shading**: material colour multiplier per cube face so a block
   reads as a volume even at noon and at night. (§3)
5. **Warm/cool split**: sunlit surfaces warm (`#fff2d8` light), shadow/sky
   fill cool (`#cfe8ff` hemisphere). Never neutral grey light. (§3)
6. **Saturation hierarchy**: hero and interactables (torch, bed, chest,
   ores, flowers) are the most saturated things on screen; terrain is
   mid-saturation; distant layers desaturate toward fog colour.

QA screenshot test ("real game vibe"): from spawn at day, dusk and night you
must see ≥4 depth layers (foreground blocks → village/trees → mountains →
sky gradient), the hero must pop from the ground by colour, and no large
area may be a single flat colour.

---

## 1. Biome palettes

Hex values are texture base colours (before light). Each biome must be
recognisable from the minimap alone and in a 2-second screenshot.

### Plains (spawn, default)
| Role | Hex |
|---|---|
| Grass top | `#66bb3a` mid, `#71c544` light, `#4f9429` dark |
| Dirt | `#8a5a33` / `#7c4f2b` / `#a06a3d` |
| Oak leaves | `#2e7d32` / `#3f9142` / `#1b4d20` |
| Oak log | `#6d4c2f`, bark groove `#4e351d` |
| Flowers | `#ff5a7a` pink, `#ffd23f` yellow, `#ff8c42` orange, `#c77dff` violet, `#ffffff` |
| Water (river/lake) | `#2e7fd9`, shallow edge `#5fb2e8` |
| Accent | hero teal `#00acc1` reads against this green — keep spawn here |

### Forest (denser, darker, cooler)
| Role | Hex |
|---|---|
| Grass top (tint) | same grass texture, material tint `#b9d9a8` → renders ≈ `#4e8f2e` |
| Pine leaves | `#1f5c33` / `#2a7040` / `#123d20`, needle fleck `#3f9142` |
| Pine log | `#54381f` / groove `#38240f` |
| Forest floor | dirt darkened: `#6f4525` / `#5d3a1f`, moss fleck `#3d7a34` |
| Mushrooms / glowcap | cap `#d64541` with `#f5f0e6` dots; glowcap `#7fe7d2` (emissive-look, §5) |
| Fog tint influence | pull fog 15% toward `#9fc7a8` inside forest |

### Desert corner (hot, pale, high value contrast)
| Role | Hex |
|---|---|
| Sand | `#e8d89a` / `#efe0a8` / `#dcc67f`, ripple shadow `#cdb46e` |
| Sandstone (under sand, ruins) | `#d9c284` with band `#c4a96a` |
| Dry grass tuft | `#c9b458` / `#a8943e` |
| Cactus | `#3e8e4f` / rib shadow `#2c6b3a` / spine dot `#e8f5d8`, flower `#ff5a7a` |
| Dead bush | `#8a6a3a` twigs on transparent |
| Rock | `#a89a86` / `#8f8271` |
| Accent | terracotta pot / ruin brick `#b5533c` |

### Snow hill (bright, blue shadow — never pure white everywhere)
| Role | Hex |
|---|---|
| Snow top | `#f4f8fc` / `#ffffff` sparkle / `#dbe9f5` shadow cluster |
| Snow side (on dirt/grass) | top 4 rows snow, below dirt `#7c4f2b` |
| Ice (frozen lake edge) | `#a8d8f0` / crack `#eaf9ff` / deep `#6fb3dd` |
| Snowy pine leaves | pine palette + `#eef5fb` dusting on top rows |
| Stone (exposed) | `#8d8d8d` cooled with tint `#c9d4e2` |
| Accent | red berry bush `#d64541` dots on `#2a7040` |

### Village (warm, built, lamplit at night)
| Role | Hex |
|---|---|
| Plaster wall | `#f0e2c4` / `#e2d0a8` / shadow `#cbb489` |
| Timber frame | `#6d4c2f` beams on plaster (texture, §5) |
| Dark roof (slate) | `#4a5a6a` / `#3a4856` / highlight `#62788c` |
| Terracotta roof | `#c05a40` / `#a94a34` / highlight `#d4714f` |
| Path | `#b59a6b` packed earth, pebble `#8d8272`, edge grass |
| Door / shutters | `#7c4f2b` door, `#2e7d6b` shutters, brass knob `#d4a017` |
| Lamp glow | flame `#ffb347`, halo `#ff9a3c` (§3) |
| Crop rows | soil `#5d3a1f`, sprout `#71c544`, wheat `#e3c565`, pumpkin `#e07b2a` |

### Cave (dark, but readable — blue-grey, not black)
| Role | Hex |
|---|---|
| Cave stone | `#6e6e78` / `#5c5c66` / `#82828e` (cooler than surface `#8d8d8d`) |
| Deep stone (lower levels) | `#4c4c58` / `#3e3e4a` |
| Gravel floor | `#7a746c` / `#655e55` / fleck `#948c80` |
| Stalactite / dripstone | `#9a8f7d` (decor cone/box, not a block) |
| Glow crystal cluster | `#7fe7d2` core, `#3ec9ae` edge (MeshBasic, §5) |
| Lava pool (deep cave only, optional) | `#ff7a1a` / `#ffb347` / crust `#5c2e1a` |
| Ambient floor | hemisphere never below §3 night values; cave reads by torch pool + crystals |

**Biome transitions:** 2–3 block blend band — mix the two ground types
checkerboard-by-noise (e.g. grass→sand: grass, dry grass tint `#d8d98a`,
sand). Hard straight biome borders look like a map editor, not a world.
Paths and the river are the visual glue between biomes: path colour
`#b59a6b` and water `#2e7fd9` stay constant everywhere.

**Minimap colours** (extend `MAP_COLORS`): grass `#5fae35`, forest grass
`#3e7a2e`, pine leaves `#1f5c33`, sand `#e8d89a`, snow `#f4f8fc`, path
`#b59a6b`, plaster `#f0e2c4`, slate roof `#4a5a6a`, terracotta `#c05a40`,
water `#2e7fd9`, ice `#a8d8f0`, cave entrance `#3e3e4a`, cactus `#3e8e4f`.

---

## 2. Sky & background layers (living background)

Layer stack, back to front. Total extra cost: ~6 draw calls, no textures
bigger than 256px.

### 2.1 Gradient sky dome (replaces flat `scene.background`)
- `SphereGeometry(160, 24, 12)`, `BackSide`, `depthWrite:false`, `fog:false`,
  follows player X/Z each frame (Y fixed). Camera far stays 220.
- One `ShaderMaterial`, 3-stop vertical gradient, uniforms updated per frame
  from the day cycle (lerp between the phase colours below — do not hard-cut):

```glsl
varying vec3 vP;
void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }
// fragment:
varying vec3 vP; uniform vec3 top; uniform vec3 horizon; uniform vec3 bottom;
void main(){
  float h = normalize(vP).y;                       // -1..1
  vec3 c = h > 0.0 ? mix(horizon, top, pow(h, 0.55))
                   : mix(horizon, bottom, pow(-h, 0.7));
  gl_FragColor = vec4(c, 1.0);
}
```

Phase colours (top / horizon / bottom):

| Phase | Top | Horizon | Bottom |
|---|---|---|---|
| Day | `#3d8fd1` | `#bfe6f7` | `#8fcbe8` |
| Golden / dusk | `#3a4a8c` | `#ff9a56` → pink band `#ff7e7a` at sun side | `#7a5a7a` |
| Night | `#060a1e` | `#16224a` | `#0b1026` |
| Rain (day) | `#5a6d7e` | `#9fb2bf` | `#7e939f` |
| Rain (night) | `#0a0f1c` | `#232e3e` | `#121a26` |

Dusk extra: tint horizon toward `#ff9a56` only near sun azimuth — cheap
version: a big additive sprite (radial gradient, `#ff9a56`, opacity ≤0.45)
placed at sun position on the dome. Same sprite, smaller and `#fff3b0`,
is the sun halo all day. One canvas radial-gradient texture serves sun halo,
torch halo and lamp halo.

### 2.2 Sun & moon
- Sun: keep sphere, colour `#ffdf6b`, radius 2.2 → disc + halo sprite scale
  ~14, opacity 0.5 day / 0.85 dusk. `fog:false`, `MeshBasicMaterial`.
- Moon: sphere radius 1.5, canvas texture 128×128: base `#e8ecf5`, craters
  `#c9d2e0` (6–8 soft circles), limb shading darker `#aebbd2` on one side.
  Halo sprite `#bcd2ff` opacity 0.25. Moon opposite sun, as now.
- Both ride radius ~95 from player (inside dome, outside mountains).

### 2.3 Stars
- Keep `Points`, raise to 500, two layers: 380 at size 0.45 opacity ≤0.8,
  120 at size 0.9 opacity ≤1.0. Colours: mostly `#ffffff`, sprinkle
  `#cfe0ff` and `#ffe9c4` via vertex colours. Twinkle: layer opacity
  `base * (0.9 + 0.1*sin(t*2 + layer))` — no per-star update.
- Optional milky-way band: 150 extra points clustered along a tilted great
  circle, size 0.35, opacity ≤0.35. Cheap, big night-sky payoff.
- Fade in by daylight factor exactly as now (`starMat.opacity`).

### 2.4 Clouds (upgrade the slabs, keep them blocky)
- 12 cloud groups, each 3–6 boxes, shared geometry + **one** shared material
  so dusk/night/rain tint is a single colour lerp. Flat bottoms (all boxes
  same base Y), stepped tops — voxel clouds, not blobs.
- Two-tone via material array on the box: top `#ffffff`, sides `#dbe9f5`,
  bottom `#b9cddd`. Opacity 0.85, `castShadow:false` (cloud shadows on a
  1024 map look like dirt), height Y 26–32 (above village roofs, below dome),
  drift +X 0.5–0.8 u/s, wrap relative to player (±70) so the 64-map never
  runs out of clouds.
- Tint by phase: day `#ffffff`, dusk `#ffb59a`, night `#2c3a55`,
  rain `#6d7c8a` with opacity 0.95 and height lowered to Y 22–26.
- Rain clouds: 4 extra darker groups `#55636f` that fade in only in rain.

### 2.5 Distant mountains & sea (the horizon layer — new)
- **Sea**: `CircleGeometry(150)` at water level Y≈3.3, colour `#1f6fb8`
  day (lerp with phase: dusk `#7a5a8c` reflection tint, night `#0d2a4a`,
  rain `#3d5a6e`). The playable river/lake plane stays transparent
  `#2e7fd9` opacity 0.72 above it. Fog does the horizon blend — sea disc
  must reach into full fog (far plane of fog < 150) so its edge is invisible.
- **Mountains**: two silhouette rings generated once from a seeded ridge
  line (triangle strip / extruded `Shape`), radius ~105 (near) and ~130
  (far), peak heights 14–26 and 20–34. `MeshBasicMaterial`, `fog:false`,
  colour set per frame = mix of biome rock and horizon colour (aerial
  perspective by hand, since fog would also eat the peaks unevenly):
  - near ring: day `#6d87a3`, dusk `#5a4a6e`, night `#141e38`, rain `#5f7280`
  - far ring: 35% closer to horizon colour than near ring, every phase.
  - Snow caps: second small strip on the tallest peaks, `#eef5fb` day →
    `#8fa3c4` night. One extra mesh, worth it.
- Rings follow player X/Z (like dome) so they never get closer. They are
  scenery, not terrain — no collision, never reachable, and that is fine:
  fog + the sea explain why.
- Village smoke: 3 chimneys, each a `Points` column of 14 soft sprites
  (`#e8ecf5`, opacity 0.35, rising + drifting +X, recycling). Signals
  "people live here" from across the map. Cost: 3 draw calls.

### 2.6 Fog
Fog colour = **horizon colour** of current phase (never zenith). Linear fog:

| Condition | Near | Far | Colour |
|---|---|---|---|
| Day | 38 | 95 | `#bfe6f7` |
| Dusk | 32 | 82 | `#e8a37a` (blend horizon toward rock) |
| Night | 22 | 64 | `#16224a` |
| Rain day | 18 | 55 | `#9fb2bf` |
| Rain night | 14 | 46 | `#232e3e` |
| Underwater | overlay div as now, `rgba(20,90,190,.45)`; also pull fog to 2–14 `#1f5fa8` while head is under | | |

Lerp near/far over ~4s when rain starts/stops; never snap. On a 64×64 map
day far 95 means the far corner is hazed but the village (mid-map) is clear
from spawn — depth without hiding gameplay.

---

## 3. Lighting plan (phone budget)

Hard budget: **1 shadow-casting directional light + 1 hemisphere light +
≤4 pooled point lights (no shadows). No ambient light on top** (hemisphere
is the ambient). No post-processing. `MeshLambertMaterial` everywhere except
emissive-look bits (`MeshBasicMaterial`: flame, crystal, eyes, halo sprites).

### 3.1 Sun/moon directional (the one shadow light)
Reuse the existing light; at night it becomes moonlight (same light, new
colour/angle) so shadows never disappear and never double.

| Phase | Colour | Intensity | Notes |
|---|---|---|---|
| Day | `#fff2d8` | 1.15 | warm sun |
| Dusk | `#ffab63` | 0.75 | long shadows, low angle |
| Night (moon) | `#8fb0e8` | 0.35 | cool, from moon azimuth |
| Rain day | `#d7e2ea` | 0.7 | sun behind cloud, shadows soften (raise `shadow.radius`) |

- Shadow map 1024×1024 (keep). Ortho box 44×44 centred on player (covers
  view + village street; far terrain unshadowed is hidden by fog anyway).
- **Texel snapping** to kill shimmer while walking: snap light target X/Z to
  a 44/1024 ≈ 0.043 grid. `shadow.bias = -0.0005`, `shadow.normalBias = 0.02`.
- Only hero, mobs, trees, village structures and exposed blocks cast;
  clouds, particles, decor tufts, glass do not. Blocks already instanced —
  keep `castShadow` on instanced meshes except glass/leaves (leaves casting
  solid shadow looks wrong and costs fill; tree trunk shadow + blob under
  canopy, §3.3, reads better).

### 3.2 Hemisphere fill
| Phase | Sky | Ground | Intensity |
|---|---|---|---|
| Day | `#cfe8ff` | `#6a8f5a` | 0.85 |
| Dusk | `#8c7ab8` | `#5a4a3a` | 0.6 |
| Night | `#2c3e66` | `#1c2620` | 0.42 |
| Rain | `#9fb2bf` | `#4a5a4e` | 0.7 |
| Cave (player underground) | lerp toward `#33404f` / `#1a1a22`, 0.38 | | |

Night/cave floor is deliberate: silhouettes + torch pool carry the scene,
but the player can always see the block in front of them. Never pitch black
— that reads as a bug on a phone in daylight.

### 3.3 Face shading + fake AO (free depth)
- Per-face material colour multiplier on block material arrays:
  top `#ffffff`, +X/−X sides `#d9d9d9`, +Z/−Z sides `#c2c2c2`,
  bottom `#8c8c8c`. Lambert + directional still applies on top of this.
  Single-material types keep one material (1 draw call); only multi-face
  types (grass, snow, log, path, bed, chest, plaster) pay for arrays.
  Target: ≤35 block draw calls total.
- Baked edge shading in side textures: row 0 lightened 12%, row 15 darkened
  18% (§5 helper). This is the cheapest "bevel" there is.
- Blob contact shadows: circle plane (radial gradient texture, black,
  opacity 0.28) under hero, each mob, each tree canopy. Scales down/fades
  as hero jumps/flys. Grounds characters when the shadow map is coarse.

### 3.4 Torch / lamp fake glow (no light-per-torch)
Three layers, only the first is a real light:
1. **Pooled point lights: max 4.** Each frame assign to the 4 nearest lit
   torches/lamps (or held torch = always slot 0). Colour `#ff9a3c`,
   intensity 1.1, distance 9, decay 2. Flicker: `intensity *= 0.92 +
   0.08*sin(t*13 + seed) * sin(t*7.3)`. No shadows.
2. **Halo sprite** at every flame: additive, radial gradient `#ffb347`,
   scale 1.7, opacity 0.32 (day) → 0.5 (night). One shared texture/material
   per opacity bucket; sprites are cheap, cap ~40 lit torches rendered.
3. **Ground light disc**: additive plane radius 2.3 under wall torches/lamps
   on the floor, opacity 0.22 night / 0.06 day. Sells light pooling where
   the point-light pool ran out.
- Flame itself: two crossed planes or one small box, `MeshBasicMaterial`
  `#ffb347` core with `#ff7a1a` tip texture, scale pulsing ±8% at ~9Hz
  offset per torch. Village lamp: same flame inside a glass box
  (`#ffe9b0`, opacity 0.35) on a post — reads as a lamp, not a torch.

---

## 4. (Reserved — world layout is G1 Design; art assumes WORKFLOW map)

Plains centre-south (spawn), forest west, desert south-east corner, snow
hill north, river running north→lake, village centre-east on the path,
cave mouth in the north-west hill. Art only requires: spawn view shows
plains + village roofs + snow hill + mountains in one frame.

---

## 5. Texture direction — canvas recipes

All recipes are painters for the existing `pixTex(seed, painter)`:
`painter(x, y, r)` returns a hex string for pixel (x,y), x,y ∈ 0..15,
y=0 is top. `pick(r, arr)` already exists. Two helpers the builder adds once:

```js
// 2x2 cluster noise: value changes in blobs, not confetti (kills paper look)
const blob=(x,y,r,arr)=>pick(rng(seedOf(x>>1,y>>1)),arr); // or hash(x>>1,y>>1)
// edge shading for side faces: lighten row0, darken row15 — apply as wrapper
const shade=(hex,f)=>{/* scale rgb by f, return hex string */};
```

Simpler and sufficient: choose colours with `pick(r,…)` but weight the array
(mid colour ×3, light ×1, dark ×1) and overlay explicit motifs (cracks,
ribs, clusters, bands) at fixed/seeded positions. Motifs are what the eye
reads at phone size; speckle is only seasoning. **Rule: if you squint at
the texture at 32px and see only noise, it fails.**

Existing textures: keep palettes, re-weight arrays as above, add edge
shading to grass side / dirt / log side / brick. Specific upgrades:

- **Grass top** `#5fae35/#66bb3a/#57a02e/#71c544/#4f9429` + 6% blade flecks
  `#8fe05a` in vertical 1×2 pairs. Forest/desert variants = material tint,
  not new textures.
- **Stone** `#8d8d8d` base + 3 seeded crack polylines `#6e6e6e` (random walk
  4–6 px) + top-left highlight flecks `#a8a8a8`. Flat grey speckle is the
  single most "paper" texture in the build — cracks fix it.
- **Leaves** (all variants): dark holes 14% `#1b4d20` (keep), plus light
  clusters `#4fae4a` on top rows, darker toward bottom rows (canopy shading
  baked in). Slight transparency is **not** used (sorting cost); holes are
  dark pixels, not alpha.

### New blocks

**Sand** (exists — refine): base pick `[#e8d89a ×3, #efe0a8, #dcc67f]`;
ripple lines: `if ((y + ((x>>2)%2)) % 5 === 4) return "#cdb46e"` broken by
`r()<0.3` gaps; 2% shell fleck `#fff6e0`. Side face: same, ripples become
horizontal strata every 4 rows `#d9c284`.

**Snow block / snowy grass**: top pick `[#f4f8fc ×3, #ffffff, #dbe9f5]`,
2% sparkle `#ffffff` single px. Side: rows 0–3 snow palette with ragged
edge (row 3 snow only if `r()<0.6`, row 4 if `r()<0.25`), below dirt
palette. Pure snow block side: snow palette + strata shadow row 11
`#dbe9f5`.

**Cactus** — yes, include; desert needs a silhouette. Not a full cube:
instanced box 0.7×1×0.7 (same cell collision), stacked 1–3 high, occasional
arm box 0.35×0.5×0.35. Side texture: vertical ribs `x%4===0 → #2c6b3a`,
else pick `[#3e8e4f ×3, #479e5a]`; spine dots `#e8f5d8` at `(x%4===2 &&
y%3===1)`; top: `#479e5a` with centre flower `#ff5a7a` on 1-in-4 plants
(separate small box, not texture). Touch damage is G1's call; art: spines
must be visible so damage never feels unfair.

**Village plaster + timber** (wall): base pick `[#f0e2c4 ×3, #e2d0a8]`,
timber beams: columns `x<2 || x>13` and rows `y<2 || y>13` → log palette
`#6d4c2f` with groove; diagonal brace on one variant texture. Plain plaster
(no timber) for upper floors. This one texture makes houses read "village"
from 30 blocks away.

**Village wood**: dark log (forest pine log palette) for posts/beams;
planks exist (`#c9a35f`) — add pale planks variant tint `#e8d9b0` for
floors/doors. Door: thin box 0.9×1.9×0.12, texture: vertical planks
`#7c4f2b`, iron bands rows 3 and 12 `#4a4a52`, knob `#d4a017` at (12,8),
small window rows 2–5 cols 5–10 glass palette. Shutters: two thin boxes
`#2e7d6b` with slat lines.

**Roof tiles** (two colours, same painter): rows of 4px: row offset
alternates; tile body slate `[#4a5a6a ×3, #62788c]` or terracotta
`[#c05a40 ×3, #d4714f]`; bottom row of each course shadow `#3a4856` /
`#a94a34`; vertical seam every 4px offset by course. Roof blocks are full
cubes in stepped pyramid — texture must read from above and from the side.

**Path block**: top: base pick `[#b59a6b ×3, #a68a5c, #c4aa7c]`, pebbles
8% `#8d8272` / `#9c9182` as 1–2px, worn centre lighter `#cbb489` where
`|x-7.5|<4 && |y-7.5|<4` weighted. Side: dirt palette with top 3 rows path
colour ragged edge (like grass side). Gravel variant: base
`[#948c80, #7a746c, #a89e90]`, no centre wear.

**Ores** (in cave stone, not surface stone): base = cave stone painter,
then 4–5 seeded clusters: each cluster = 2×2 blob + 1px highlight at its
top-left. Cluster colours:
- Coal `#2b2b30`, highlight `#55555e`
- Copper `#c46a3a`, highlight `#e89a63`
- Iron `#d8c9b8`, highlight `#f2e8da` (pale metal in dark rock reads well)
- Sun Crystal `#ffd23f`, highlight `#fff3b0` + faint emissive-look: draw
  1px halo `#8a6a1a` around clusters; block also gets a halo sprite when
  exposed in darkness (reuse torch halo, opacity 0.15, colour `#ffd23f`).
  Original name, original look — no copied gem shapes.
- Glow crystal (decor, not ore block): 3 tilted boxes 0.18×0.5×0.18,
  `MeshBasicMaterial #7fe7d2`, halo sprite opacity 0.2. Cave landmark.

**Torch** (item + placed): stick box 0.12×0.55×0.12 `#6d4c2f` tilted 12°
when wall-placed; head box 0.2×0.22×0.2, texture: charcoal `#3a2e22` base,
flame gradient rows `#ff7a1a` → `#ffb347` → `#fff3b0` tip. Hotbar icon:
same painter on transparent, stick diagonal. Glow per §3.4.

**Bed**: one cell, box 0.95×0.45×0.95 (headboard box 0.95×0.7×0.12 at one
edge, planks texture). Top texture: rows 0–4 pillow `#f5f0e6` with seam
shadow `#d8cfba`, rows 5–15 blanket pick `[#c0392b ×3, #a93226]` with
stripe rows 7 and 13 `#f0e2c4`, fold shadow row 5 `#7e241b`. Side: wood
frame `#7c4f2b` + blanket edge. Red blanket = instant "sleep here" read,
matches hearts. Outfit-colour blanket variant later, not now.

**Chest**: box 0.88³. Texture all sides: planks darkened `#a67c44`, iron
band rows 4–5 `#4a4a52` with rivet dots `#8d8d96`, lid line row 5 shadow
`#5d3a1f`, front latch cols 7–8 rows 4–7 `#d4a017` with keyhole `#3a2e12`.
Open animation: lid = separate thin box rotating −70° (builder splits
geometry; texture unchanged). Sparkle particles on open (§7).

**Glass** (refine — currently too milky): frame 1px `#eaf9ff`, interior
**transparent** (alpha in canvas: clear, then diagonal shine band
`x-y===4||x-y===5` at `rgba(255,255,255,0.55)`, one corner glint 2×2).
Material opacity 0.28, `depthWrite:false` (keep). Village window variant:
frame `#7c4f2b` wood + cross mullion cols/rows 7–8, warm tint interior
`rgba(255,201,102,0.18)` so lit windows glow at night without a light.
Stained accent (village hall only): diamond motif `#ff5a7a/#ffd23f/#3ec9ae`.

**Brick** (exists — refine + add stone brick): brick keep palette, add
per-brick value variation (whole 7×3 brick picks one of
`#b5533c/#a94a34/#c05a40`, not per-pixel) + mortar `#e0d6c8` with shadow
row under each course. Stone brick: blocks 7×3, palette
`[#8d8d8d, #828282, #989898]`, mortar `#5c5c66`, occasional moss fleck
`#3d7a34` bottom rows (cave/village well).

**Leaves variants** (one painter, palette swap):
| Variant | Mid | Light | Dark hole |
|---|---|---|---|
| Oak (plains) | `#2e7d32` | `#4fae4a` | `#1b4d20` |
| Pine (forest/snow) | `#1f5c33` | `#2a7040` | `#123d20` (+ snow dust rows 0–3 `#eef5fb` 40% on snow variant) |
| Blossom (1–2 trees by village) | `#f2a7c3` | `#ffc4d9` | `#d97ba3`, falling petals §7 |
| Autumn (forest edge accent) | `#d97b2a` | `#e89a3c` | `#a85a1e` |

Apple dots on oak: 3% px `#d64541` in clusters of 2 — signals food source
for hunger system. Tree shapes: oak = round canopy (current), pine = cone
stack (3 shrinking layers + spike), blossom = wide flat canopy. Silhouette
differs per biome, not just colour.

**Tools/items icons** (hotbar, canvas 64×64 transparent, diagonal pose):
pickaxe head `#8d8d96` / handle `#8a6a3a`; axe head `#8d8d96` wedge;
sword blade `#dfe6ee` edge `#ffffff`, guard `#d4a017`, grip `#5d3a1f`;
apple `#d64541` + leaf `#3f9142`; bread `#d9a45c` crust `#b57f3a` score
lines `#f0d9a8`. Held in hand as flat extruded shape or small box group —
never a floating icon sprite in third person.

---

## 6. Character & mobs

### 6.1 Hero — keep the identity, 3 outfit colours
Proportions, face, hair spikes and teal default stay (the project owner knows this
hero). Outfit choice at start card + pause; stored in save. Parameterise
existing `hoodFront/hoodBack` painters by palette; icon differs per outfit.

| | A. Teal Explorer (default) | B. Sunset Runner | C. Violet Night Owl |
|---|---|---|---|
| Hoodie main | `#00acc1` | `#f2792f` | `#7c4dbd` |
| Hoodie dark | `#00838f` | `#c85a1a` | `#5e35a0` |
| Accent (zip/cuff/stripe) | `#ffd23f` | `#fff3b0` | `#7fe7d2` |
| Chest icon | ★ star (keep) | ☀ sun disc | ☾ crescent |
| Pants | `#3949ab` | `#37474f` | `#263238` |
| Shoes | white `#ffffff` / sole `#ff4081` | white / sole `#00acc1` | white / sole `#ffd23f` |
| Back text | BUILD (keep) | RUN | EXPLORE |

Skin `#ffd9a0`, hair `#5d4037`, face texture unchanged for all three.
Sleeve colour in first-person hand follows outfit main. Selected outfit
swatch in UI gets gold ring (§8).

### 6.2 Hero animation notes (extend existing `animateHero`)
Keep: walk/run opposite swing, idle breathing, air pose, swim paddle,
break/place right-arm swing, held-item bob. Add:
- **Run lean**: torso pitch +8° at full speed, arms swing ±0.95 rad,
  footstep dust puffs (colour = block underfoot) every step cycle.
- **Jump/fall**: stretch +6% Y on jump, squash −10% Y for 0.12s on landing
  (scale hero group, feet planted), arms up only when falling fast.
- **Blink**: eyelid boxes or face-texture swap every 2.5–5s, 0.12s closed.
  Idle >4s: head looks left/right slowly (±0.4 rad), then back.
- **Tool swings**: pickaxe = overhead chop (arm −2.6→−0.6 rad), axe = side
  chop (arm z-rotation), sword = diagonal slash + white arc sprite fading
  0.15s. Break cracks: crack overlay texture on targeted block, 3 stages,
  dark lines `#1a1a1a` alpha — feedback before the block pops.
- **Eat**: item to mouth, head nod ×3, crumb particles `#d9a45c`.
- **Sleep**: hero lies on bed (rotate −90° X, on blanket), eyes closed
  face, "Zzz" sprites rising, screen fades to dawn. 
- **Hurt**: red flash (material emissive-look via colour lerp to `#ff5252`
  0.15s), tilt away from hit, invulnerability blink (opacity via visible
  toggle 8Hz — Lambert transparency sorting not needed).
- Blob shadow under hero always (§3.3), shrinks with height.

### 6.3 Mobs — original looks, silhouette first
Existing pig/sheep/Night Walker stay, refined; new ones per WORKFLOW.
All: box-built, blob shadow, leg-swing walk, head bob, eyes are
`MeshBasicMaterial` so they read at night. No copied designs or names.

| Mob | Look (hex) | Size / anim notes |
|---|---|---|
| Pig (keep) | body `#f2a7bb`, snout `#e07f9d`, ear triangles, curly tail box | 0.95 long; trot, occasional head-down sniff |
| Sheep (keep) | wool `#f5f5f0` puffy body (slightly larger box, bumpy texture), face/legs `#8a8a8a` | graze: head dips to grass 2s |
| Sun Hen (new) | body `#fff6e0`, comb `#d64541`, beak `#f2a33c`, tail fan `#e8d9b0` | 0.5 tall; peck anim, wing flutter hop, follows seed/bread |
| Meadow Bunny (new) | `#cfc4b8` body, long ears pink inner `#f2a7bb`, white tail puff | hop locomotion (arc + squash), ear flop lag |
| Dusk Fox (new, forest edge) | `#e07b2a` body, white chest/tail tip `#fff6e0`, dark legs `#4a3226`, big ears | trot; sits at dusk, ears twitch; shy, runs from player |
| Village Keeper (NPC) | plaster-cream tunic `#e8d9b0`, brown belt `#6d4c2f`, straw hat disc `#e3c565`, skin tones vary `#ffd9a0/#c98d5f/#8a5a3a`, apron variant `#2e7d6b` | walks paths, stops at stalls, wave when player near, "!" quest marker sprite `#ffd23f` |
| Night Walker (keep) | body `#2b2440`, head `#3a3157`, glowing eyes `#ffd23f`, long arms | lurch walk (arms sway opposite, head tilt), eyes visible through fog = warning |
| Wall Crawler (new, spider-like climber) | low wide body `#3a2e4a`, 8 thin legs `#2b2138` (4 per side, animated ripple), 4 eyes `#ff5252` in a row, fangs `#e8ecf5` | climbs walls/trees (body pitches to surface), drops on silk line (thin white box) at dusk from canopy |
| Cave Bat (new) | body `#4a3a5c`, wing planes `#6a557f` flap 10Hz, ears, eyes `#ffb347` | hangs upside down in cave, flutters in loops when player near; harmless ambience |
| Pond Duck (new) | body `#f5f5f0`, head `#2e7d6b`, beak `#f2a33c` | paddles lake, leaves V wake (fading white plane), quack bob |

Counts alive at once (phone): day animals ≤8, villagers ≤5, night hostiles
≤5, bats ≤6. Despawn/freeze beyond 40 blocks from player (fog hides it).

---

## 7. Ambience (living world, particle-cheap)

All ambient life uses `Points` or ≤12 small meshes total. No per-particle
meshes. Everything fades with distance/fog and pauses off-screen biome.

| Effect | Recipe | Count / cost |
|---|---|---|
| Birds (day) | distant flock: 7 "V" shapes = 2 triangles each flapping via wing rotation sin(t*6+phase), dark `#2c3e50` silhouette, circling high Y 30–38. Near songbird: tiny body `#3d8fd1` + belly `#fff6e0` perched on fence/tree, hops, tail flick | 7 + 2 meshes |
| Butterflies | 2 wing planes (0.18) flapping sin(t*14), colours `#ff8c42`, `#c77dff`, `#5fb2e8`, `#ffd23f`; wander lissajous around flower patches, height 0.6–1.4 | ≤8, day + plains/village only |
| Fireflies | `Points` additive, sprite dot `#c8ff7a`, size 0.35, opacity pulsing per-point via shader-free trick: 3 point clouds with phase-offset global opacity; drift sine around forest edge + lake shore | 60 pts, night only |
| Rain | `Points` streak texture (thin vertical gradient `rgba(190,215,235,0.7)`), 700 points in 30×22×30 box around camera, fall speed 18 u/s, slight slant, recycle to top; splash: 40 ring sprites on ground fading; ground darkens (terrain material colour ×0.85), fog per §2.6, sky/clouds grey (§2), rain sound hook for G3 | 700 pts, 2 draw calls |
| Snowfall (snow hill) | same system, round soft sprite `#ffffff`, 400 pts, fall 2.5 u/s, sway | swap texture/speed by biome |
| Falling leaves/petals | `Points` small quads `#3f9142` forest / `#ffc4d9` blossom, spiral down from canopy, 80 pts | forest + village |
| Desert dust | `Points` `#e8d89a` opacity 0.25 streaming +X at knee height, gust pulses | 120 pts, desert only |
| Pollen / motes (plains day) | `Points` `#fff3b0` opacity 0.35 drifting in sunbeams near trees | 50 pts |
| Water life | lake surface sparkle: additive points `#bfe6f7` twinkling on water plane; ripple rings where river meets lake + duck wake | 80 pts |
| Torch smoke | 6 sprites per lit torch rising, `#9aa3ad` opacity 0.18 (only nearest 8 torches) | pooled |

Weather rhythm (art side): rain ~20% of days, starts with cloud darkening
over 10s before first drops; never rains first morning (tutorial clarity).
Fireflies + lamp glow + moon = night must look inviting, not just dangerous.

---

## 8. UI style (English only)

Keep the proven landscape layout: minimap + hearts top-left, joystick
bottom-left, action buttons right cluster, hotbar bottom-centre, icon
buttons top-right, centre always clear. Style upgrade only:

- **Panels**: `background: rgba(13,24,38,0.62)`, border
  `2px solid rgba(255,255,255,0.35)`, radius 12px, backdrop blur **off**
  (phone cost) — translucency + border is enough over a bright world.
- **Type**: system-ui, weight 800 for labels, 700 body; white `#ffffff`
  with `text-shadow: 0 1px 3px rgba(0,0,0,0.6)`. Min size 10px, HUD
  numbers 13–15px. Sentence case, English only: "Day 3", "Night",
  "Creative · Unlimited blocks", quest text below.
- **Accent colours**: gold `#ffd23f` = selected/quest/important, teal
  `#00acc1` = primary action (Play button gradient `#00acc1→#00838f`,
  keep green `#43a047` acceptable — pick teal to match hero), red
  `#ff5252` = hearts/danger, hunger drumstick `#e07b2a` full /
  `rgba(255,255,255,0.35)` empty.
- **Hearts + hunger**: row of 5 hearts `♥` `#ff5252` with dark outline
  (text-shadow), hunger row of 5 drumstick icons under hearts; lost heart
  animates scale-pop. Day pill next to minimap: `☀ Day 3` / `🌙 Night`.
- **Minimap**: rounded square (world is square), 2px white-35% border +
  outer shadow, biome colours §1, height shading (darken cell by
  `(maxY-topY)*4%`), water `#2e7fd9`, player white arrow with black edge
  (keep), `N` label top-centre, village = gold dot, quest target = pulsing
  gold diamond, cave mouth = dark dot. Redraw at current 0.18s cadence.
- **Hotbar**: slots 40px, panel style above; slot shows block icon (use the
  actual canvas texture as CSS background via `toDataURL` once — icon =
  real texture, no separate art), name under in 7–8px caps, count badge
  top-right (dark pill, white 9px), tool durability bar bottom (3px,
  `#71c544` → `#ffd23f` → `#ff5252`). Selected: gold border 3px, lift
  −3px, slot background `rgba(255,210,63,0.30)` (keep current behaviour).
  Scrollable row if >9 items; never cover joystick/buttons.
- **Quests card**: top-right under icon buttons, width ≤210px, panel style,
  header `★ Quests` gold 12px, rows: checkbox `☐/☑`, text 12px, progress
  `2/3` right-aligned muted `#bcd2e8`. Examples: "Build a house",
  "Survive 3 nights", "Find the cave crystals", "Plant 5 saplings".
  Completed row: green check `#71c544`, strikethrough, card pulses once,
  toast "Quest complete: Build a house ★". Collapsible to a `★` button;
  auto-collapse in portrait. Never centre-screen.
- **Toast**: current pill, panel style, gold left border 3px for quest/
  unlock, red for danger ("Night Walkers are coming!").
- **Buttons**: circular, panel style, icon + 8px label under (JUMP / BREAK /
  PLACE / FLY / DOWN — keep), `:active` gold fill `rgba(255,210,63,0.55)`
  (keep). FLY on-state teal fill `rgba(0,172,193,0.65)`.
- **Start card**: dark panel `rgba(13,24,38,0.92)`, title "Block Builder"
  32px 800 with gold underline bar, hero preview (render hero group to a
  small canvas or CSS-drawn swatch row), outfit picker: 3 round swatches
  (hoodie colours §6.1) with gold ring on selected + name under
  ("Teal Explorer" / "Sunset Runner" / "Violet Night Owl"), controls list
  with icons, Play button full-width teal. Background: live world slowly
  orbiting behind the card (already rendering — just move camera), so the
  first thing the project owner sees is the living world, not a menu.
- **Guide/tutorial**: English, teach-by-doing toasts with arrow pointing at
  the relevant button (gold pulsing ring on that button), max 1 line each:
  "Move with the joystick", "Drag to look around", "Tap BREAK to break a
  block". No wall of text.

---

## 9. Performance budget (art must respect — QA checks)

| Item | Budget |
|---|---|
| Shadow lights | 1 (1024 map), point lights ≤4 pooled, hemisphere 1 |
| Block draw calls | ≤35 (instanced per type; arrays only multi-face types) |
| Sky/background draw calls | ≤10 (dome, sun, moon, 2 halos, 2 star layers, sea, 2 mountain rings, snow caps) |
| Clouds | 12–16 groups, shared material, no shadows |
| Particles (all ambience + bursts) | ≤1,600 points alive; bursts reuse existing 70-mesh pool |
| Ambient creatures | ≤12 meshes (birds/butterflies); rest is Points |
| Textures | 64×64 canvas each, ≤40 textures, NearestFilter, no mipmaps needed |
| Pixel ratio | ≤1.5 (keep), antialias on |
| Per-frame art updates | colour lerps + sine drifts only; no texture redraws, no geometry rebuilds for ambience |

If a phone test drops frames: cut in this order — rain points 700→400,
cloud groups 12→8, star layer 2 off, halo sprites cap 40→20. Never cut
sky gradient, horizon rings, face shading or fog: those *are* the vibe.

## 10. Build order (art priority for G3)

1. **Must**: sky dome + phase colours, fog table, sea + mountain rings,
   face shading + texture edge shading, re-weighted existing textures,
   biome palettes/tints, torch/lamp glow pool, minimap colours.
2. **Should**: new block textures (§5), clouds two-tone + tint, stars
   2-layer, moon texture, outfit picker (3 palettes), quests card style,
   blob shadows, crack overlay, chimney smoke.
3. **Later**: rain/snow systems, fireflies/butterflies/birds, blossom tree,
   stained glass, milky way, duck wake, eat/sleep animations.

Screenshot checkpoints for Lead/QA: spawn view day/dusk/night/rain, village
street at night (lamps on), cave mouth looking in (torch + crystals),
desert corner noon, snow hill looking back at village. Each must pass the
§0 depth-layer test before release.
