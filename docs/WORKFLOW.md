# Games-13 Team Workflow

the project owner's rule (2026-12-20): a smaller phone version must NOT compromise
features, quality, or game concept. Games must feel like a real, proper
"OG" game — big map, living background, proper character, real vibe.
Game language/guide/UI: English only. Final product: Android app
(website/GitHub Pages is only for testing). Premium features only after
the app runs and people play. Original names/assets only — no copied
names, characters, or textures from the original games.

## The team (roles)

Muse runs the team. Each role is a separate subagent with its own brief,
so work is checked by fresh eyes, not only by whoever built it.

1. **Lead Developer / Producer (Muse, main chat)**
   Owns the plan, scope, quality bar, and final call. Splits work,
   reviews every role's output, pushes/deploys, verifies live, reports
   to the project owner with a copyable link. Never ships below the quality bar.
2. **Game Designer / Researcher**
   First checks how the original game actually plays: mechanics,
   controls, HUD/layout, camera POV, what makes it fun, progression.
   Writes the design brief: core loop, features (must/should/later),
   map/world plan, controls layout sketch (landscape/portrait, button
   positions), difficulty curve. No building before this brief.
3. **Art Director**
   Visual identity: colour palette, lighting, sky/background layers,
   character design, textures, UI style. Checks screenshots against
   "real game vibe" — depth, atmosphere, no flat/paper look.
4. **Frontend / Gameplay Developer**
   Builds the game: world/map, character + animation, controls, HUD,
   game feel (particles, screen feedback, sound hooks). Smooth on a
   low-end phone is a hard requirement, not a nice-to-have.
5. **Backend / Systems Developer**
   Save system, performance budget (instancing, LOD, chunking), data
   model for world/inventory/progression. Later, at app stage:
   accounts, leaderboard, multiplayer, premium — only when the project owner says
   so, never fake a backend before it is needed.
6. **Tester / QA**
   Independent from the builder. Runs code checks + headless gameplay
   tests, checks phone layout (landscape fit, buttons clear of centre
   view, character visible), spawn safety, save/load, edge cases.
   Files bugs back to Lead; builder fixes; QA re-tests.
7. **Release**
   Push only intended files, wait for GitHub Pages, download live file
   and byte-compare with local before telling the project owner it is live.

## Pipeline (every game, every big update)

- **G0 Research** — original game checked (mechanics + mobile layout).
- **G1 Design brief** — core loop, feature list, map plan, controls
  layout, quality targets. Lead approves scope (Ponytail: cut what the
  need does not justify, never cut quality/concept).
- **G2 Art direction** — palette, character, background, UI style.
- **G3 Build** — Frontend + Systems build in one file per game
  (single HTML, Three.js CDN only, no telemetry/other network).
- **G4 QA gate** — Tester verifies: syntax, headless gameplay tests,
  layout rules, English-only UI, performance budget, save/load.
  Fail = back to build, not to the project owner.
- **G5 Release** — push, live byte-verify, copyable link to the project owner.
- **G6 Feedback loop** — the project owner plays/screenshots; fixes go through
  G3-G5 again. Screenshot problems become standing rules in AGENTS.md.

## "Real game vibe" quality bar (checklist)

- [ ] Big, explorable map with zones/biomes, not one small flat arena
- [ ] Living background: sky layers, clouds, distant mountains/sea,
      ambient creatures, day-night or weather where it fits
- [ ] Proper character: visible, animated (run/jump/idle/action),
      held item/tool, shadow
- [ ] Game feel: particles, hit/place feedback, sounds, music/ambience
- [ ] Real HUD like the original mobile game: minimap, health,
      hotbar/inventory, compact buttons clear of centre view
- [ ] Progression: goals, unlocks, day counter, score/levels
- [ ] Save that survives closing the game
- [ ] Tutorial/guide in English, first 30 seconds teach by playing
- [ ] Smooth on the project owner's phone (performance budget checked by QA)

## Block Builder "OG upgrade" plan (first use of this workflow)

Current: 28x28 island. Target: a real small world.
- Map 64x64 (chunked/instanced, fog + LOD so phone stays smooth):
  plains, forest, desert corner, snow hill, river + lake, mountains,
  a small village (houses, paths, lamps), caves with ores.
- More blocks + tools: pickaxe/axe/sword (crafting-lite), torch with
  light, bed to skip night, chest storage.
- Survival-lite: hunger bar, eat apples/bread from trees/village,
  more mobs (day animals, night walkers + spider-like climber).
- Ambience: birds, butterflies, fireflies at night, rain sometimes,
  wind/ambient sound, background music toggle.
- Character: skin/outfit choice (3 colours), better animation.
- Quests/goals card: "Build a house", "Survive 3 nights", etc.

Backend note: no server yet — save stays on-device. Accounts,
leaderboard, multiplayer and premium come at the Android-app stage,
with the project owner's OK, after games run well.

## Studio roles merged in (the project owner shared a 32-role studio prompt, 2026-12-20)

Useful extra roles adopted, mapped onto the pipeline above. Reports to
the project owner label work by role, e.g. [Game Designer], [Tester/QA]. Phase
summaries go to the project owner, but routine phases do NOT wait for "approve to
continue" — the project owner gave autopilot for routine work and dislikes repeated
permission asks; approval is only for big scope changes, money, paid
plans, public contact details, account settings.

Adopted now:
- **Product Owner + Project Manager** = Lead's planning job (vision,
  MVP scope, milestones) at G1.
- **Market Researcher** = part of G0 research (competitors, gaps).
- **UX Researcher / UI-UX Designer** = layout/HUD design at G1-G2
  (phone layout rules came from the project owner's screenshots).
- **Sound Designer** = music/SFX list at G2, implemented at G3.
- **Solution Architect / Database Architect** = Backend/Systems at
  G1/G3 (tech stack, save-data schema).
- **Code Reviewer** = separate check inside G4 (not the builder):
  bugs, bad practices, dead code.
- **Performance Tester** = G4 budget check (instance counts, fps
  risks, file size, load time).
- **Security/Privacy check** = G4: no telemetry/egress, no data leaks,
  safe local storage, only approved external resources. (SQL
  injection etc. apply only when a real backend exists.)
- **Accessibility check** = G4 basics: readable text, button size,
  colour contrast, works without sound.
- **Release Manager checklist** = G5 (push intended files only, live
  byte-verify, copyable link, rollback = previous commit).
- **Technical Writer** = English in-game guide + README per game.
- **Legal/Compliance** = original names/assets, licences of libraries
  (Three.js MIT), privacy note at app stage.
- **Community/Feedback + Data Analyst** = G6: the project owner's feedback and,
  later, player metrics decide next update.

Deferred until Android-app / public launch stage (say why, don't fake):
SRE/monitoring, Support Engineer, Marketing/ASO, DevOps CI/CD beyond
GitHub Pages, Cloud Engineer, Mobile Developer (Capacitor wrap),
AI/Prompt Engineer (only if a game needs AI features), Pen Tester
(full, once accounts/server exist), Business Analyst (user stories
folded into design brief for now).
