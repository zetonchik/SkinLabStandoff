# SKIN LAB 1.0 BETA — 3D inspection engineering notes

_Last updated: 2026-12-25._

## Current architecture (first-person viewmodel)

- The app is a single-page Three.js application in `index.html` (GLTFLoader + OrbitControls, no build step).
- Catalog items live in the `items` array. `selectItem(item)` shows the orbit-inspection mode (`previewMode = 'inspect'`).
- The first-person mode is started by `selectLoadoutPreview()` (`previewMode = 'loadout'`):
  - `camera.add(viewmodelRoot)` — the viewmodel lives in camera space; `updateFirstPersonCamera()` keeps the camera at the origin looking down `-Z`.
  - The rig is `models/first-person-arms/arms_rig.glb` (54 nodes, one `ArmsMesh` skinned mesh with 1176 triangles: 588 right-arm + 588 left-arm triangles, 18 animation clips).
  - `attachRigToViewCamera()` removes the rig's own preview `camera` node transform and applies the shipped viewmodel pose:
    `viewmodelRoot.position = (-0.02, 0.065, -0.02)`, `rotation = (π/2, -π/2, 0)`, `scale = 1`.
  - Both arms stay visible in every mode (1176 triangles total: 588 left + 588 right). The temporary left-arm masking for knives was removed so the left hand is visible in the knife stance.
- Animations:
  - Knife: `knife_idle` is split into `skinlabKnifeRestBody` (body without `hand.R`/`palm0x.R` tracks) and `skinlabKnifeGrip` (hand.R/palm quaternion tracks), so the palm keeps its knife grip while the body plays `knife_idle`. `playInspectAnimation()` plays `knife_draw` once and then returns to `knife_idle`.
  - Weapon: `guard_idle` plays full-body; `playInspectAnimation()` plays `guard_draw` once and then returns to `guard_idle`.
  - Glove slot swaps the arm texture (`arms_01.png` bare hand, `arms_gloves_01.png` black glove) via `applyGloveTexture()`; it is a texture variant, not separate glove geometry.

## Grip and attachment math

- Anchor: `skinlabKnifeAnchor` is parented to `hand.R`. Its position is the average of `palm01..04.R` world positions, lerped 40% toward `hand.R`, plus `+0.0265` on local Y (five-centimeter-style palm offset from earlier calibration).
- Weapon hierarchy: `skinlabKnifeAnchor` → `weaponGripTransform` (config rotation/scale) → `autoFitTransform` (auto center/normalize) → `skinlabWeaponModel` → GLB scene.
- `autoFitTransform.scale = weaponLength / longest` (base length `0.37` for knives, `0.62` for firearms). The old `/ 0.32` divisor was a leftover from the discarded `viewmodelRoot.scale = 0.32` layout and is removed.
- Debug grip config fields: `gripPoint` (weapon GLB coordinates), `targetPoint` (anchor-local coordinates), `rotation` (XYZ degrees), `scale`.
  Stored locally under `skinlab-weapon-grip-v2` (the old `skinlab-weapon-grip-config` key is ignored on purpose). The `GRIP CALIBRATION · DEBUG` panel also exposes `viewmodel_root_x/y/z` sliders; its orange/green markers are only visible while the panel is open.
- Knives — frame-matching grip:
  - The auto-fit basis is computed from the weapon bounds in auto-fit space: `pommel0` = longest axis, `thick0` = smallest side axis (blade thickness).
  - Target basis in camera space (then mapped into `hand.R` space): blade direction `(-0.15, 0.80, -0.58)` = forward/up with a slight tilt to the left, blade flat normal `(0, 0, 1)` facing the camera.
  - `knifeGripQ = Basis(-bladeDir, v2, v3) * Basis(pommel0, u2, u3)ᵀ` → Euler XYZ degrees for `weaponGripTransform.rotation`.
  - Default knife scale is `0.85`; it is no longer multiplied on every load.
  - Default grip point: M9 = 12% from the pommel end (fingers just under the guard); kunai = 28% from the pommel end (middle of the handle, ring behind the fist).
- Firearms — axis alignment:
  - Default grip point = 22% along the longest axis from the minimum end, y = 25% of height.
  - The weapon's local long axis is rotated to camera-space `(0, 0.30, -0.95)` (up/forward) with a world-space axis correction.
- Determinism: before computing the grip the weapon loader calls `mixer.setTime(0)` and updates world matrices, so the pose is always evaluated at `knife_idle`/`guard_idle` time 0. `window.__skinlabApplyGripCalibration()` recomputes the anchor offset and reports `gripError` (expected ≈ 0).

## Verified state (2026-12-25, fresh browser profile)

| Item | Grip rotation XYZ° | Scale | gripError | Triangles | Result |
| --- | --- | --- | --- | --- | --- |
| M9 Bayonet Blue Blood | 88.9, -2.6, -140.5 | 0.85 | 0 | 1176 | Right hand at lower-right holding the handle, blade points up/forward with a slight tilt to the left; left open hand at lower-left, elbows off-screen |
| Kunai Luxury | 122.3, 1.5, 175.9 | 0.85 | 0 | 1176 | Same framing, blade up/forward with a slight left tilt, fingers wrapped around the middle of the handle, ring behind the fist; left hand visible |
| AKR 2 YEARS | -21.7, -64.0, -64.3 | 1 | 0 | 1176 | Both hands visible, rifle held in right fist, barrel toward upper-left |
| AWM 2 YEARS | -21.7, -64.0, -64.3 | 1 | 0 | 1176 | Same weapon pose, stable across `guard_draw` → `guard_idle` |

- Live playback (not frozen) stays stable through `knife_draw`/`guard_draw` → idle for both knives and both checked weapons; both hands are visible in the knife stance.
- Debug hooks: `window.__skinlabArm` (`mixer`, `root`, `camera`, `rig`, `weapon`, `actions`, `animationTime`), `window.__skinlabSetArmAnimation(name)`, `window.__skinlabWeaponDebug` (`gripError`, `calibration`, `bounds`, `weaponLongAxisWorld`, …), `window.__skinlabDebug`.
- CI: `.github/workflows/first-person-visual-check.yml` opens the app in Playwright, clicks `#inspectAnim` (default = M9 knife), screenshots `first-person.png` and asserts: `gripError < 1e-4`, knife scale within 0.5…1.2, and triangle count in 1000…1300 (both arms visible). It no longer references the removed module-scope `viewmodelRoot`.

## Known limitations / next steps

- Knife left hand is the rig's relaxed open guard hand from `knife_idle` (not holding anything), matching the Standoff 2 knife-ready silhouette; the knife itself is held by `hand.R` and stays locked to the palm through `knife_draw` and `knife_idle`.
- Firearms use the rig's generic two-fist `guard_idle` guard pose; only the right palm carries the weapon anchor. The left hand does not actually grip the handguard, and there are no per-weapon pistol-grip offsets yet. During the lowest part of `guard_idle` sway the stock can be clipped by the bottom edge of the canvas.
- Weapon scale is a single `0.62` assumption for all firearm types (currently AKR/AWM/M4A1/MP7); re-check if pistols or other proportions are added.
- The shipped `viewmodelRoot` position was tuned for knife framing (`y = 0.065`); weapons sit lower because of the guard pose. Separate root poses per item type would be a follow-up if needed.
- `models/psx-first-person-arms-free-game-assets.zip` (source of `PSX_First_Person_Arms.glb` and textures) and the weapon GLBs are bundled in the repo; confirm redistribution rights/attribution before public promotion. `models/archie__standoff_2.glb` stays as an internal reference only (CC BY 4.0, Daxgon).

### Knife geometry added (2026-12-25)

- Catalog grew from 15 to 20 items: KARAMBIT, BUTTERFLY, FANG, SCORPION and JAGDKOMMANDO were added as **BASE MODEL** (rarity «Базовое») — original base geometry without the original skin textures.
- Source geometry: public fan Unity repository `SavelichevB/Standoff2---Glass---Unity` (FBX: `Karambit.fbx`, `Butterfly.fbx`, `Fang.fbx`, `Knife Scorpion.fbx`, `jKommando(1)(1).fbx`). The repository has **no explicit license** and is a community port of Standoff 2 assets, so it is used as geometry reference only; redistribution rights must be resolved before public promotion.
- Conversion pipeline: `FBX2glTF.exe` v0.9.7 (`-i <in.fbx> -o <out>.glb -b`) → `tools/normalize_glb.py` (strips FBX2glTF's 1×1 yellow placeholder textures, applies a neutral steel PBR base: baseColor `[0.80, 0.83, 0.88, 1.0]`, metallic `0.70`, roughness `0.30`) → `models/`.
- Original check: shapes were compared side by side with the CC Attribution Sketchfab originals (KarambitFbx_Skins_Standoff 2 — NeneSModel; FangFbx_Skins_Standoff 2 — NeneSModel; Standoff 2 Butterfly — AliSalmanov). Reference grid: `tools/shots/nk_vs_orig.png`. Matches: Karambit finger ring + serrations + curved talon blade; Fang finger ring + curved blade; Butterfly slotted twin handles + clip-point blade.
- No original skin textures: an earlier attempt to bake procedural two-tone "skins" and name them (Neon Tide, Emerald Fang, …) was rejected because invented skins are not originals; the catalog now exposes them honestly as base models.
- Sizing quirk: Karambit/Butterfly/Jagdkommando FBX are authored at ~0.003 m, Fang at 0.275 m, Scorpion at 15.5 units. `autoFitTransform` normalizes the first-person weapon to `0.37 m` (`fitScale = 0.37 / longest`); the orbit viewer (`selectItem`) additionally scales a model up by `1 / orbitMax` when its largest bound is below `0.05`.
- Grip: all knives except M9/Kunai now use `otherKnifeGripPoint = center` with the long axis at `max − longest × 0.22`, replacing the old `[0, 0, 0]` centre grip. Frame matching gives Karambit/Butterfly/Fang/Jagdkommando `rotation = [122.3, 1.5, 175.9]`, `scale = 0.85`, `gripError = 0`; Scorpion is Z-long with 6 material slots → `rotation = [156.5, -63.6, 78.2]`, grip point `z = 4.80`, `gripError = 0`.
- Triangle counts (FPS load): Karambit 1951, Butterfly 5416, Fang 1740, Scorpion 976, Jagdkommando 2204. All load through GLTFLoader and hold in the right palm; screenshots: `tools/shots/nk_fps_m.png`, `tools/shots/nk_orbit_m.png`.
- Still missing from the requested list: **Sting** and **Deagle** (no downloadable source found without a Sketchfab login; `/v3/models/{uid}/download` returns 401), plus original texture sets for the five new knives.

## Viewmodel pass (2026-12-27)

- **Left hand (knife viewmodel)** — `applyViewmodelTune()` (called from `animate()` after `mixer.update`) rotates `upper_armL` toward `VM_DEFAULTS.knifeLeftHandTarget = [-0.30, -0.32, -0.30]` (camera space) by pre-multiplying `parentQ⁻¹ · delta · parentQ`; animations rewrite the bone every frame, so nothing accumulates. Result for knives: `handL` camera-space `(-0.287, -0.295, -0.259)`, px `(479, 1109)` → below the canvas (canvas `x 413..1542, y 313..862`), i.e. out of frame at bottom-left. Firearms keep the original left-arm pose (supporting hand visible). Grid: `tools/shots/vml2_grid.png`, live: `tools/shots/vmv_grid.png`.
- **`viewmodelRoot.position` (brief values 0.20–0.24 / −0.20…−0.24) — rejected with evidence.** With `rotation.y = -π/2` the root's local X is camera depth and local Z is camera X, so `(0.22, -0.22, -0.02)` moved `handR` to cam `(0.518, -0.428, -0.302)` → px `(1749, 1235)`, outside the canvas (only the blade tip left in frame). Kept `viewmodelRoot.position = (-0.02, 0.065, -0.02)` → `handR` cam `(0.278, -0.143, -0.302)` px `(1391, 803)`. Even small nudges (+0.04 in X / −0.03 Y) cut the knuckles at the bottom edge: `tools/shots/vmr_grid.png`, `tools/shots/vmr2_grid.png`.
- **`viewmodelRoot.rotation.y = 0.75–0.80 rad` — rejected with evidence.** `rotation.y = 42.97°` (0.75 rad) → `handR` cam `(-0.071, 0.424, -0.302)` px `(872, -55)` (above the frame); `45.84°` → `handR` px `(845, -51)`. Sweep −47°/−60°/−70°/−110°/−133°: −70° turns the blade horizontal and −133° drops the hand below frame, so only −90° (`-π/2`) keeps the blade forward-up in the lower-right corner: `tools/shots/vmry_grid.png`, `tools/shots/vmry2_grid.png`.
- **Fang scale** — 0.78 (was 0.85 for all knives; per-item exception `item.file === 'fang_standoff_2.glb' → .78` in `gripBase.scale`). Grid: `tools/shots/fangsc_grid.png`.
- **Procedural steel for the five new knives** — `applyProceduralKnifeSteel(root, item)` runs in both `selectItem` (orbit) and `selectLoadoutPreview` (FPS). Per-vertex colour gradient along the weapon long axis (luminance 0.58 → 0.92 toward the tip), multiplied by a generated 512² albedo canvas (`grain`: brushed streaking, fine scratches) and a matching roughness canvas (`rough`: brushed + 110 bright/dark scratches; material `roughness = 0.52 × map`, `metalness = 0.72`). Works without UV layout assumptions because the gradient is per-vertex and the scratch maps only need the existing `TEXCOORD_0`. The five originals (M9, Kunai) are untouched. Grids: `tools/shots/steel_grid.png`, `tools/shots/steel_zoom.png`, `tools/shots/steel2_grid.png`.
- **Sway** — `window.__skinlabSway = {enabled, posAmp: .003, rotAmp: .004}`; `applyViewmodelTune()` adds sin waves (1.1/2.3/1.6/2.9 Hz for position, 0.9/1.3/0.7 Hz for rotation) around the tuned base. Measured over 1.83 s on Fang: max |Δpos| = `(0.004, 0.003, 0)`, max |Δrot| = `(0.004, 0.004, 0.0024)` rad.
- **Inspect on F** — `keydown` `KeyF` (ignored while typing in inputs/selects, outside FPS loadout) calls `playInspectAnimation()`, which plays `knife_draw`/`guard_draw` and, for knives, also runs a procedural twirl of `skinlabKnifeAnchor` about the camera Y axis (360° over 1.8 s, sin tilt 0.55 rad) applied as `parentQ⁻¹ · q · parentQ`; the anchor quaternion returns to identity afterwards. Click/tap inspect stays wired through `fps-click-inspect.js`.
- **Lights** — added `AmbientLight(0xa9c9ff, .25)` and a fill `DirectionalLight(0xcfe4ff, .4)` at `(2.5, -1.5, 3)`; rim raised to `0x8fd8ff, .6`. Key (1.6) and hemisphere (1.0) unchanged. Grid: `tools/shots/light_grid.png`.
- **Performance** — renderer `setPixelRatio(Math.min(devicePixelRatio, 1.5))`; snow canvas `dpr = Math.min(devicePixelRatio, 1.5)` and `COUNT = Math.min(50, Math.floor(innerWidth / 22))`. Verified at DPR 2: renderer ratio 1.5, snow ratio 1.5, 50 flakes.
- **UI** — loadout lab actions collapsed to a single 5-column row (panel height 368 → 297 px at 1600×1000), and mobile (≤600 px) type/controls raised to ≥12 px with 40–44 px tap targets, single-column catalog cards; `#firstPersonView` at y≈254 on 390×844, no horizontal overflow. Shots: `tools/shots/audit_desktop_bottom.png`, `tools/shots/audit_mobile.png`, `tools/shots/audit_mobile_2.png`.

- **Studio polish (2026-12-27, after the measurement pass)** — `RoomEnvironment` PMREM is now assigned to `scene.environment` in `init3D()`, which gives the procedural steel maps real specular highlights (Fang orbit view went from matte grey to bright brushed steel; FPS knives/weapons keep the same framing and grip, re-verified on Fang/M9/AKR/MP7); orbit framing tightened (`dist = max * 1.35`, was `1.9`) so models fill the stage; UI display font switched from Orbitron to Rajdhani (Manrope + Rajdhani per the design checklist), root palette aligned to `#0a1018 / #0f1724`, `#eef6ff`, `#8fa6c0`, `#4db8ff`, `#a66bff`; tool buttons (first-person, reset, fullscreen, capture, inspect hint, save/random/delete loadout) now use inline 1.5 px-stroke SVG icons; `#gripCalibration` is hidden via CSS even when the debug hooks create it; inspect hint reads `НАЖМИ НА НОЖ ИЛИ F — INSPECT`. Shots: `tools/shots/orb_env_*.png`, `tools/shots/envfps_grid.png`, `tools/shots/audit_desktop.png`, `tools/shots/audit_desktop_bottom.png`, `tools/shots/audit_mobile.png`, `tools/shots/audit_mobile_2.png`.
## Redesign pass (2026-12-27, after the studio polish)

- **Layout: single-screen app shell.** Sticky 66 px top bar; compact hero ("ТВОЯ КОЛЛЕКЦИЯ В 3D" + catalog counter); `workspace` grid `320px / 1fr` (catalog left, viewer dominating); a single control row under the stage (scene select, primary "Играть от первого лица", "Снимок"); compact LOADOUT LAB strip at the bottom (3 slots + "В руках" + name + save + random + saved + clear). Catalog list scrolls inside its own panel with a thin custom scrollbar; "Очистить" clears the slots when no saved loadout is selected (otherwise deletes the selected one, as before). All IDs/classes used by `first-person-visual-check.yml`, `fps-click-inspect.js` and `fps_helpers.mjs` are preserved.
- **Type & palette.** Deep `#0a1018` background with radial cyan/violet glows; one primary accent `#4db8ff` (violet `#a66bff` secondary); Manrope body 13 px, Rajdhani headings/labels (letter-spacing 1.4-2.6 px), `tabular-nums` for counters. Desktop body height 1000 px at 1600x1000 (no page scroll).
- **Buttons.** `.tool.primary` = accent gradient (only the orbit-state "Играть от первого лица" and "Сохранить"), `.secondary` = dark outlined ("Снимок", "Обычный осмотр" in FPS, "Очистить"), `.ghost` = borderless icon buttons (reset, fullscreen, random, debug). Hover lifts/highlights, `:active` = `scale(.96)` + glow. `setFpsButton()` toggles `primary <-> secondary` so the return-to-orbit action never reads as an active tab.
- **Brand core.** The WebGL sphere (`brand-core.js`, still running and still cycling `#brandCoreState` 01->02->03->01 for CI) is visually replaced by a CSS prism gem: rotating conic ring + faceted diamond gradient (`#f4fcff -> #4db8ff -> #a66bff`); each click rotates the gem by 120 deg and shifts its hue. The canvas is kept at `opacity:0` so the CI contract is untouched.
- **Catalog cards.** Real model thumbnails `thumbs/<glb>.png` (20 files, rendered once by `tools/gen_thumbs.mjs` through GLTFLoader + RoomEnvironment at 260x170, alpha); a text `iconFor()` fallback shows if an image fails. Hover: 2 px lift + glow; active card: accent outline + inset bar.
- **Rarity system (Standoff 2 tiers).** `rarityInfo()` maps model metadata (RU labels) and EN tier names to the canonical 7 tiers and labels: Common grey, Uncommon light-blue, Rare blue, Epic purple, Legendary pink, Arcane red, Nameless (iridescent). Catalog 20 items: Epic 8, Legendary 7, Common 5. Card pill and `#selectedMeta` use the tier label + tier class.
- **Viewer.** Stage keeps its glow/grid; interaction hint is a contrast pill (`ЛКМ — вращение · Колесо — масштаб · ПКМ — перемещение` on desktop, `Крути пальцем · Щипок — зум` on mobile). Orbit default framing `dist = max * 1.08` (was `1.35`; `frameModel` only, viewmodel untouched). `#gripCalibration` is hidden by default and toggled by the sliders button in the top bar (`body.debug-on`), which also sets `panel.open`.
- **Micro-motion.** Panel fade/slide-in, card/thumb hover easing, snow reduced to `<= 40` flakes at `alpha 0.10-0.38`; all motion respects `prefers-reduced-motion`.
- **Mobile (390x844).** Viewer first (stage ends ~681, `#firstPersonView` y=222 <= 300), catalog below (list max-height 340 px), loadout single-column selects (full names visible), all readable type >= 12 px (`ui_audit` small-font list is empty), tap targets 40-44 px, no horizontal overflow. Hero title wraps to two lines ("ТВОЯ КОЛЛЕКЦИЯ" / "В 3D"), counter chip sits on the eyebrow row.
- **Verification.** `ci_check.mjs` OK (AKR gripError 1.4e-17, tris 1176), `all_fps.mjs` 7 knives + 13 weapons exit 0, `inspect_check.mjs` OK (F -> `knife_draw`, search focus ignored), `ui_audit.mjs` desktop bodyH 1000 / mobile overflowX 0 / no small fonts. Screenshots: `tools/shots/rd_desktop_orbit.png`, `rd_desktop_fps_knife.png`, `rd_desktop_fps_akr.png`, `rd_desktop_debug.png`, `mob_orbit.png`, `mob_fps.png`, `mob_bottom.png`, `audit_*.png`.
- **Known open item (next step).** Firearm viewmodel left hand (e.g. AKR) is still posed in mid-air by the original arm animation; the knife right hand holds the handle in a fist rather than a wrap grip. Left as separate viewmodel steps after this UI pass.

## Historical notes

### Archie GLB inspection

File: `models/archie__standoff_2.glb` — GLB 2.0, 1,666,328 bytes, one mesh (`Object_0`), one primitive, one material (`DefaultMaterial.007`), 3,283 vertices, 11,100 indices, three scene nodes, no skins/skeleton/animations. Bounds X [-0.6440, 0.6499], Y [-0.2267, 0.2051], Z [0, 1.7882]. Implication: a single static character mesh; it cannot be used as a rigged first-person arm without triangle-level extraction. The Source metadata identifies the model as “ARCHIE | Standoff 2” by Daxgon, CC BY 4.0; it is intentionally excluded from the selectable catalog.

### Hand/glove asset research

Sketchfab leads (not bundled): “Warden Hands Standoff 2 (Riged)” (no verified detail page), “FPS Hands (rigged)” by EvolveGames (CC Attribution, generic FPS hands), “Standoff 2 gloves Tiger” (CC Attribution gloves, not full arms). Steam Workshop ports of Standoff 2 `c_hands`/glove handgroups and agent models are community ports of game content; they are research leads only and must not be republished without permission from the rights holders.

Glove architecture decision: a shared first-person hand/arm rig with interchangeable textures (current implementation) or separate glove geometry when a legally cleared asset is verified. Flat overlays or color-only placeholders must not be presented as 3D gloves. No verified downloadable glove geometry has been integrated yet.
