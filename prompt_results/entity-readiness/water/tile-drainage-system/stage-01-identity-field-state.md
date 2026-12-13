# Stage 1: Identity and field state

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Concern | Symbol | file:line | Evidence |
|---|---|---|---|
| Default design | `DEFAULT_TILE_SYSTEM` (15 m, 1.1 m, 12 mm/day, 95,000 c/ac) | `src/farmbench/engine/tile-drainage.ts:70-75` | source-verified |
| Envelope | `TILE_DESIGN_BOUNDS` (spacing 5-60, depth 0.3-3, coefficient 1-50) | `tile-drainage.ts:84-92` | source-verified |
| Shape validation | `validateTileSystem` throws on out-of-band values and non-integer cost | `tile-drainage.ts:95-141` | source-verified |
| Field record | `FieldDrainage` (`tileInstalled`, `tile`, condition, blowout, outlet, waterway, asset factor) | `tile-drainage.ts:28-67`; `src/farmbench/engine/state/field-state.ts` (`drainage?`) | source-verified |
| Status tool | `get_drainage_status` (installed, blowout, condition %, effective mm/day, service factor, outlet, retention, waterway, storm probability, next tool) | `src/farmbench/tools/registry/infrastructure.ts:915-990` | source-verified |
| Invariants | `assertDrainageState` bounds fractions, design band, condition/gain | `src/farmbench/engine/state/invariants-extra.ts:2060-2130` | source-verified |

The tile system is per-field drainage state, not a catalog water source; the
`water` catalog holds well/surface sources only (`catalog/data/water/water.json`).
The status read derives every number from persisted state. Stage verdict:
**fully functional**.
