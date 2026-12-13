# Stage 5 — Physics gating

Question: confirm an explicit standard flag does not allocate rasters or enable zone/cell physics reserved for realism.

## Source evidence

- `gridTickEnabled` (`src/farmbench/engine/spatial/grid-tick.ts:344-350`) checks only that some field has both `gridRef` and `zones`. It does not read `runConfig.spatial.gridEnabled` or `zonesEnabled`.
- Opening fields always carry zones and a `gridRef` (`src/farmbench/engine/scenario.ts:724-725`; `buildGridRefForField` defaults `cellM` to 1, `scenario.ts:498-540`).
- `applyGridTickToState` is called unconditionally at the tail of the agronomy system (`agronomy.ts:2219`) and allocates rasters via `ensureFieldGrid` on first use.
- A workspace search for `gridEnabled`/`zonesEnabled` in `src/` finds only the config type, `resolveSpatialConfig`, the invariant type check (`invariants-advanced-systems.ts:408-409`) and a comment in `work-orders.ts:1120`.

Therefore `gridEnabled: false`/`zonesEnabled: false` do **not** disable the grid or zones; the physics stays enabled. Conversely, `gridEnabled: true` is the default and does not *enable* anything extra. The flags are inert either way.

## What is missing

- A real opt-out. If the flags are meant to select physics, they must gate `gridTickEnabled` (and zone creation) or be removed.

## Assessment

Flags do not enable realism physics (it is always on), but they also do not disable it as named. The guarantee "explicit standard flag does not enable realism-only physics" is vacuously true; the flag semantics are misleading.

Runtime behavior: **not re-probed**.
