# Stage 2 - Placement

`rentedHivesForField` and the placement factor must attribute real colonies to the orchard block, and a caller hive count must not inflate the effect.

## Trace

- **Exposed.** `manage_bees` actions that move/place hives and set seams (`place`, `reposition`, `upsert` via `registry-apiary-upkeep.ts`); the readout appears in apiary observation and `canonicalPollinationFactor`.
- **Reachable.** Placement requires a persisted `apiarySeams` entry binding the colony to the field and a live colony (population > 0). A colony reserved by a contract cannot be moved away without a stand plan (`STAND_PLAN_REQUIRED`, enabling `manage_bees`).
- **Executed.** `rentedHivesForField(state, fieldId, yearIndex, day)` sums, across apiary entries, `(healthPct/100) * placementFactor` only for colonies that are (a) named by an active pollination contract for that year/day, (b) alive, and (c) bound by seam to that field. Effective hives are therefore state-derived; no tool argument supplies a hive count to `pollinationFactor`.
- **Effective.** A caller cannot inflate hives by passing a number: `pollinationFactor` takes `effectiveHives` from the field path, and `placementFactor` comes from persisted placement/seam state. Moving a colony off the block drops its contribution to zero.
- **Observable.** Apiary observation reports placement, field binding and pollination pct; alerts name misplaced or unbound colonies.
- **Settled.** No cash at placement; the contract fee settles later.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Persisted state | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- |
| Placement | `manage_bees place/reposition` | upkeep handler | seam write | `apiarySeams[]` | [[src/farmbench/tools/livestock/registry-apiary-upkeep.ts]] | source-verified |
| Attribution | readout | `rentedHivesForField` | - | contracts, apiary, seams | [[src/farmbench/engine/bees.ts#rentedHivesForField]] | source-verified |
| Factor | readout | `placementFactor` seam | - | apiary entries | [[src/farmbench/engine/bees.ts]] | source-verified |
| Move guard | `manage_bees` | `requireStandPlan` | refusal | contract | [[src/farmbench/tools/livestock/registry-apiary-upkeep.ts#requireStandPlan]] | source-verified |

## Result

**Fully functional.** Attribution requires a real colony, a contract and a field-bound seam; the caller cannot supply the hive count. Not runtime-probed.
