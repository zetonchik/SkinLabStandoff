# SKIN LAB 1.0 BETA — 3D inspection engineering notes

## Verified current project state

- The web app is a single-page Three.js application in `index.html`.
- Weapon/knife GLBs are loaded with `GLTFLoader` and viewed with `OrbitControls`.
- The Archie source asset remains at `models/archie__standoff_2.glb` and is intentionally excluded from the selectable catalog.
- The current loadout UI stores selected knife/weapon filenames in browser localStorage. It does not yet render a combined first-person scene.
- The current glove slot is an honest placeholder; there is no glove/hand model connected yet.

## Archie GLB inspection (directly inspected from repository)

File: `models/archie__standoff_2.glb`

- GLB 2.0, 1,666,328 bytes.
- One mesh (`Object_0`), one primitive.
- One material (`DefaultMaterial.007`).
- 3,283 vertices and 11,100 indices.
- Three scene nodes, with the mesh attached to the final node.
- No `skins` array, no skeleton, and no animation clips.
- Position bounds: X [-0.6440, 0.6499], Y [-0.2267, 0.2051], Z [0, 1.7882].

Implication: Archie is a single static merged character mesh. There are no separate arm objects or rig joints to pose. Extracting arms is a geometry-processing task, not a simple GLTFLoader node lookup. A safe extraction needs triangle-level selection, UV/material preservation, visual inspection, and likely manual cleanup. Do not treat a rough spatial crop as a finished first-person hand model.

Source metadata embedded in the GLB identifies the Sketchfab model ARCHIE | Standoff 2 by Daxgon and CC BY 4.0. Preserve attribution if this asset is redistributed.

## Candidate hand asset research

A Sketchfab search listing currently shows a model titled **Warden Hands Standoff 2 (Riged)**. Its preview/listing is promising, but its exact downloadable file, rig structure, textures, license, and suitability have not yet been verified. Do not integrate it until those checks are complete.

## Implementation sequence

1. Obtain and inspect a dedicated first-person hand/glove GLB (prefer the Standoff 2 Warden Hands candidate if its download and license permit use).
2. Verify mesh names, skeleton, animations, materials, texture maps, coordinate axes, and license/attribution.
3. If suitable, add it as a separate asset under `models/`; keep Archie hidden as an internal reference.
4. Build a dedicated first-person inspection scene with a fixed camera and hand rig. Add attachment transforms for knife and each weapon class.
5. First validate M9 Bayonet Blue Blood + hands on desktop and mobile; check grip alignment, clipping, scale, texture color, and frame rate.
6. Add other knives, then weapon-specific attachment transforms.
7. Add selectable glove variants only after there are actual compatible glove assets.
8. Update saved loadouts to include glove/hand variant IDs and test persistence after reload.
9. Add inspection animations only when usable rigged animation clips are available; otherwise keep stable static poses rather than faking motion.

## Acceptance checks

- The hands and held item render together in one scene and share the same camera.
- The weapon/knife sits in the grip; it does not float beside the hands.
- No visible major intersections through fingers or wrists.
- Rotation/zoom controls work on touch screens without breaking the first-person composition.
- Each selectable asset has a verified name and matching model.
- No placeholder is presented as a completed glove/hand feature.
