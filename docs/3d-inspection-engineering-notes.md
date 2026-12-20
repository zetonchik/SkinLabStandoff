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

Implication: Archie is a single static character mesh. There are no separate arm objects or rig joints to pose. Extracting arms is a triangle-level geometry-processing task, not a simple GLTFLoader node lookup. A safe extraction needs triangle selection, UV/material preservation, visual inspection, and likely manual cleanup. A rough spatial crop must not be presented as a finished first-person hand model.

Source metadata embedded in the GLB identifies the Sketchfab model ARCHIE | Standoff 2 by Daxgon and CC BY 4.0. Preserve attribution if this asset is redistributed.

## Hand/glove candidates researched

1. **Warden Hands Standoff 2 (Riged)** appears in Sketchfab's Standoff2, hands, and gloves tag listings. This is the closest thematic candidate. However, the search listing does not expose a confirmed model detail URL or enough technical/license metadata to verify the downloadable file. Treat it as a lead only; do not claim it is downloaded or integrated.
   - https://sketchfab.com/tags/standoff2
   - https://sketchfab.com/tags/hands
   - https://sketchfab.com/tags/gloves

2. **FPS Hands (rigged) by EvolveGames** is a concrete fallback candidate. Its Sketchfab page identifies it as rigged and lists CC Attribution. It is generic FPS hands, not Standoff 2-specific gloves; inspect the downloadable formats, skeleton, textures, and exact license terms before use.
   - https://sketchfab.com/3d-models/fps-hands-rigged-by-evolvegames-ebba3db8bdab40fa8bd7da5f12fd9ba7

3. **Standoff 2 gloves Tiger** is a concrete glove asset page with CC Attribution, but the page describes gloves, not a complete pair of first-person arms/hands. It may be useful only if it can be fitted to a compatible hand rig after inspection.
   - https://sketchfab.com/3d-models/standoff-2-gloves-tiger-5164e39a101c45658bfa434a3d066a10

Search evidence: Sketchfab currently lists the Warden candidate in its Standoff2/hands/gloves tags. The EvolveGames page explicitly says FPS Hands (rigged), 5.8k vertices, 11.5k triangles, CC Attribution. The Tiger page explicitly identifies a Standoff 2 gloves model, 3.9k vertices, 7.7k triangles, CC Attribution. Search results alone do not prove the actual downloaded file is a usable GLB.

## Implementation sequence

1. Acquire a hand model file from a verified source. Prefer the Warden candidate if its detail page, download, rig, textures, and license can be verified; otherwise evaluate the generic FPS rig as a technical fallback.
2. Inspect the actual downloaded GLB: mesh names, skeleton, animations, materials, texture maps, coordinate axes, and license/attribution.
3. Add it as a separate asset under `models/`; keep Archie hidden as an internal reference.
4. Build a dedicated first-person inspection scene with a fixed camera and hand rig. Add attachment transforms for knife and each weapon class.
5. First validate M9 Bayonet Blue Blood + hands; check grip alignment, clipping, scale, texture color, and performance.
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


## Additional first-person asset research (2026-12-21)

A Steam Workshop collection for Standoff 2 addons lists several community ports that advertise first-person `c_hands` and separate glove handgroups (including Revival, Reforged, and Empire glove sets). This is useful evidence that the game content has faction-specific hand variants, but it is not a clean, redistributable source for this web app. Do not extract, republish, or bundle those game-derived assets without permission from the rights holders and the relevant uploader. The Workshop page is a research lead only:
- https://steamcommunity.com/workshop/filedetails/?id=3519259481

A separate Workshop item, “Standoff 2 New Agents Playermodels,” says its character models include detailed first-person hands and body groups. It is also a community port of game content, so do not import it into the public GitHub Pages app unless redistribution rights are confirmed:
- https://steamcommunity.com/sharedfiles/filedetails/?id=3725824209

### Glove architecture decision

For the intended UI, the stable implementation should be a shared first-person hand/arm rig plus interchangeable glove geometry (preferred) or glove material variants only where the actual source asset is designed for that workflow. A glove selection must update the visible hand meshes/materials in the same first-person scene as the held weapon. Do not use a flat overlay, a detached floating glove model, or a color-only placeholder and call it a 3D glove try-on. Before implementing the selector, inspect at least one legally usable hand asset and one compatible glove asset to confirm mesh separation, UVs, rig/bind pose, and attachment transforms.

### Current blocker

No legally cleared, downloadable, technically inspected hand-and-glove asset has been obtained yet. The Sketchfab Warden listing remains unverified, and Steam Workshop community ports are not assumed redistributable. Therefore the public app code has not been changed to claim first-person hands or selectable 3D gloves. The next code change should follow asset verification, not precede it.
