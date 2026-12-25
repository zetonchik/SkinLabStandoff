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

## Historical notes

### Archie GLB inspection

File: `models/archie__standoff_2.glb` — GLB 2.0, 1,666,328 bytes, one mesh (`Object_0`), one primitive, one material (`DefaultMaterial.007`), 3,283 vertices, 11,100 indices, three scene nodes, no skins/skeleton/animations. Bounds X [-0.6440, 0.6499], Y [-0.2267, 0.2051], Z [0, 1.7882]. Implication: a single static character mesh; it cannot be used as a rigged first-person arm without triangle-level extraction. The Source metadata identifies the model as “ARCHIE | Standoff 2” by Daxgon, CC BY 4.0; it is intentionally excluded from the selectable catalog.

### Hand/glove asset research

Sketchfab leads (not bundled): “Warden Hands Standoff 2 (Riged)” (no verified detail page), “FPS Hands (rigged)” by EvolveGames (CC Attribution, generic FPS hands), “Standoff 2 gloves Tiger” (CC Attribution gloves, not full arms). Steam Workshop ports of Standoff 2 `c_hands`/glove handgroups and agent models are community ports of game content; they are research leads only and must not be republished without permission from the rights holders.

Glove architecture decision: a shared first-person hand/arm rig with interchangeable textures (current implementation) or separate glove geometry when a legally cleared asset is verified. Flat overlays or color-only placeholders must not be presented as 3D gloves. No verified downloadable glove geometry has been integrated yet.
