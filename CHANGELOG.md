# Changelog

Version scheme for every game: **vMAJOR.MINOR.PATCH**
- MAJOR = big upgrade (new world / core change)
- MINOR = new feature or update
- PATCH = bug fix / small correction

## Block Builder

### v2.3.3 — Visual, camera and aiming polish (2026-12-21)
- Camera never inside blocks: 0.15 ray steps, 0.3 sphere clearance, near 0.05, shoulder fallback; QA sweep 8,640 samples, 0 inside solid.
- Night ambient +35% moonlit blue, Night Walkers visible full body; soft time-tinted clouds opacity 0.6 with near fade; AO floor 0.58, shadow bias fixed.
- Third-person aim from camera centre then eye ray, crosshair and outline agree, no feet targeting. Day toast/HUD single source. Settings/toast overlap fixed. First-person held item 60%.
- Gameplay, saves and layout unchanged.

### v2.3.2 — Layout fit pass (2026-12-21)
- UI sizing/layout only; gameplay, saves and logic unchanged. Responsive clamp()/dvh sizing, 40–56px tap targets (PLAY 56px), one-row chips.
- Lobby fits portrait and landscape without scroll; skin preview character fixed (undeclared variable killed the preview loop); version moved to Settings > About (5-tap debug there).
- Rotate banner only in-game in portrait, once per session, 4s. Compact Backpack grid with select → Move to hotbar; compact Choose World cards; interface size default 85% for new players.
- layoutAudit() in debug panel. Layout QA gate: 7 screens × 6 viewports = 42/42 PASS in headless Chromium (does not replace a real-phone test).

### v2.3.1 — Save performance fix (2026-12-21)
- Tester review (Team Room): removed double JSON serialization on every save; world now serializes once. Save format/world/gameplay unchanged.

### v2.3.0 — Game Lobby, Claymorphism UI, app features (2026-12-21)
Gameplay and world generation unchanged; old saves/settings load,
existing save migrates automatically into World Slot 1.
- New flow: Loading -> Lobby -> Play -> Choose World -> Game,
  with a Pause screen and Back to Lobby (auto-save).
- Lobby with rotating skin preview, editable player name, days
  survived, Backpack / Skins / Settings / How to Play screens.
- Claymorphism design: soft pastel colours, puffy rounded buttons,
  soft shadows, compact clay HUD in game.
- Settings tabs: General (music/sound volume, vibration),
  Graphics (quality, FPS limit 30/45/60, interface size),
  Controls (invert look, sensitivity). Saved instantly.
- Install as app (PWA): manifest, icons, offline play after first
  load, network-first updates with an "Update ready" toast.
- Haptics on break/place/damage/craft/UI taps (can be turned off).
- 3 world slots with rename, delete, export/import backup (.json),
  auto-save every 30 seconds and on pause/exit.
- New players get Invert vertical/horizontal look ON by default;
  existing players keep their exact current behaviour.
- Clouds are soft white/grey and never go dark at dusk or night.

### v2.2.0 — Clean premium look (2026-12-21)
Visual polish only — gameplay, controls, save data and world
generation unchanged.
- Sharper rendering (pixel ratio up to 2) with Auto quality that
  steps down automatically if FPS stays low; sharper ground
  textures at an angle.
- Richer lighting (ACES tone mapping), 2048 sun shadows that follow
  the player, soft ambient occlusion in corners and block edges.
- Smooth sky gradient with sunrise/sunset sun glow, softer bigger
  clouds, fog blended into the horizon.
- Warm torch/lantern glow at night (4 nearest real lights, rest
  faked) so night looks cosy without hurting performance.
- Light vignette, brighter hero colours, soft contact shadows
  under the hero and every mob.
- Cleaner UI: rounded corners, one font, soft shadows, centred
  start screen, fade transitions.
- New Menu setting "Graphics: Auto / High / Low". Low turns off
  shadows and AO at pixel ratio 1. Debug panel shows pixel ratio
  and quality level.

### v2.1.1 — Controls and scale fix (2026-12-21)
- Fix: joystick/WASD are camera-relative in every camera mode —
  up always moves away from the camera, left/right match the screen.
- Camera: closer (distance 3.4), over-the-shoulder, FOV 70 in
  third person / 75 first person, so character and houses feel bigger.
- Village houses are taller: 4-block interior ceiling, windows at
  eye level, bigger door frames. Player 1.8 blocks, doors 2 tall.
  Existing saved worlds still load (old roof edits become upper-wall
  openings in the taller houses).
- New: tap the version text 5 times on the start screen for a debug
  panel (FPS, camera mode, joystick, yaw) for bug screenshots.
- Look controls: dragging down now looks up by default. Menu has
  "Invert vertical look", "Invert horizontal look" and a
  "Look sensitivity" slider (50-150%), all saved.

### v2.1.0 — Minecraft-style character, skins, compact HUD (2026-12-21)
- New: proper blocky humanoid character (head 8x8x8, body 8x12x4,
  arms/legs 4x12x4) with pixel-art face, hair and clothing;
  bright colours from behind, no dark blob.
- New: 6 skins — Classic Boy, Classic Girl (slim arms), Explorer,
  Miner, Knight, Farmer. Pick on the start screen or in the menu;
  choice is saved.
- New: compact HUD — hearts/hunger above the hotbar, 56px minimap
  (tap to enlarge), one menu button for Bag/Sound/Camera/Reset,
  quest icon with auto-hide, small tutorial line, 36px hotbar slots,
  48px semi-transparent buttons, Interface size slider 60-120%.
- Saved world and all features kept.

### v2.0.2 — Bug-fix patch (2026-12-21)
- Fix: tiered blocks (brick, plaster, stone, ores) can be hand-broken
  at 4x slower speed but drop nothing without the correct tool tier;
  only bedrock is unbreakable.
- Fix: placing shows a message for every failure (too far, inside
  yourself, space taken, select a block, none left).
- Fix: hold buttons keep working when the thumb slides off;
  break progress no longer resets.
- Fix: placing ignores plants (berry bush, wheat, lantern) and can
  replace a plant's cell.
- Added: "Added to bag" message when the hotbar is full, plus a
  "Move to hotbar" button on bag items.
- QA: 78/78 checks pass.

### v2.0.1 — Bug-fix patch (2026-12-21)
- Fix: terrain no longer disappears (chunks never culled/unloaded,
  camera far 320, fog pushed back, auto-quality never touches terrain).
- Fix: block outline wraps only the targeted block; block seams fixed.
- Fix: character visible — third-person back is the default every
  session; swim/buoyancy corrected.
- Added: camera cycle First -> Third Back -> Third Front,
  pinch-to-zoom, FOV 78.
- Fix: duplicate BAG removed, buttons ~70% size and semi-transparent,
  EAT moved so it never covers the quest/hint text.

### v2.0.0 — OG Upgrade (2026-12-20)
- Upgrade: 64x64 world (was 28x28 island) — snow hill, mountains,
  forest, plains, village, desert, river, lake, 2 caves with ores.
- Added: Survival + Creative modes, finite inventory, tools and
  crafting, torch / bed / chest, hunger and food, sheep shearing,
  villagers and more mobs, butterflies / birds / fireflies / rain,
  3 outfits, 7 quests, music and sound effects, save v3.
- QA: failed twice (bugs, then performance), fixed, final pass 29/29.

### v1.1.0 — Landscape layout fix (2026-12-20)
- Fix: landscape-first layout, buttons moved off the centre view,
  minimap top-left, compact hotbar.
- Added: visible character (third-person camera + first-person
  toggle), held block, dry-grass spawn, swimming.

### v1.0.0 — First release (2026-12-20)
- 28x28 voxel island, break/place blocks, 9-slot hotbar, trees,
  pond, day-night cycle, animals, Night Walkers, hearts, fly mode,
  world save.

## Obby Jump

### v1.2.2 — Character restore (2026-12-20)
- Fix: character restored to the exact pre-animation version;
  lava, birds, platform quality and run animation unchanged.

### v1.2.1 — Lava / birds / run fix (2026-12-20)
- Fix: organic lava pools, solid 3D birds and butterflies,
  natural run animation.

### v1.2.0 — Graphics overhaul (2026-12-20)
- Update: textured solid platforms, deeper lava, hazard markings,
  richer lighting and shadows.

### v1.1.0 — Character and ambient animation (2026-12-20)
- Added: detailed character (face, hair, hoodie, sneakers),
  flowing lava, birds, butterflies, drifting clouds.

### v1.0.0 — First release (2026-12-20)
- 10-stage 3D obby: checkpoints, kill bricks, moving/vanishing
  platforms, trampolines, spinners, speed pads, stars, timer.

## Candy Match

### v1.0.0 — First release (2026-12-20)
- 6x6 match-3 board, combos, 20 moves.
