# Stage 4 — Field blocking and work gating

**Result: Partially functional.** A failed gate really blocks pasture assignment and really raises theft exposure, but the general field service derate it writes is never read (M-02). A failed gate deliberately does not pause field work or irrigation.

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Access block kinds | `DRAINAGE_ASSET_KINDS = ['ditch','culvert','lane','field_entrance']`; **`gate` is excluded** | `src/farmbench/engine/infrastructure-service.ts:180-185` | source-verified |
| `infrastructureBlocksField` | true only for a failed drainage-kind asset matching the field or unscoped | `src/farmbench/engine/infrastructure-assets.ts:1249-1259` | source-verified |
| `infrastructureFieldGate` | same filter; names ids, kinds, scope and `repair_infrastructure_asset` | `src/farmbench/engine/infrastructure-service.ts:319-344` | source-verified |
| Scheduler pause | active orders pause on a drainage block with the gate's code/enabling tool | `src/farmbench/engine/scheduler/index.ts:959-998` | source-verified |
| Scheduler queue/resume | queued and paused orders are held by the same predicate | `src/farmbench/engine/scheduler/index.ts:1233-1240`, `:1710-1734` | source-verified |
| `failedInfrastructureKinds` | every failed asset whose `fieldId` matches **or is undefined** | `src/farmbench/engine/infrastructure-assets.ts:1236-1247` | source-verified |
| Pasture consumer | any failed kind (including `gate`) → `PASTURE_ASSET_FAILED` naming `repair_infrastructure_asset` | `src/farmbench/engine/housing.ts:577-609` (`:594-601`) | source-verified |
| Irrigation consumer | only `well`/`pump` failures refuse an irrigation order; a gate is irrelevant | `src/farmbench/tools/registry/field-work-irrigation-gates.ts:46-66` | source-verified |
| General derate write | `field.infrastructureServiceFactor` = product of `infrastructureKindFactor` over every kind present (gate floor 0.7) | `src/farmbench/engine/infrastructure-service.ts:227-288` | source-verified |
| General derate read | **no reader**: `infrastructureServiceFactor` appears only in `infrastructure-service.ts` and the re-export in `infrastructure-assets.ts` | grep over `src/` | source-verified |
| Drainage derate read | `field.drainage.assetServiceFactor` is consumed by `effectiveDrainageCoefficientMmPerDay` | `src/farmbench/engine/tile-drainage.ts` (per `lat.md/land-water.md#Drainage`) | source-verified |
| Rejection clears | every gate recomputes from persisted state, so repair restores the factor | `src/farmbench/engine/farm-security.ts:86-95`; `housing.ts:594` | source-verified |

## Trace

A gate registered without `fieldId` is farm-wide: its failure enters `failedInfrastructureKinds` for every field and `infrastructureKindFactor` for every gate read. `validatePastureAssignment` refuses with `PASTURE_ASSET_FAILED` and names the repair tool; the refusal is non-destructive and clears when the asset is repaired because nothing is cached. Field work orders and irrigation orders are unaffected because the gate kind is not in the access-block set and the irrigation gate only checks well/pump.

## Finding M-02 (Medium)

`applyInfrastructureServiceDerates` persists `field.infrastructureServiceFactor`, and `lat.md/land-water.md#Farm utilities` claims this general derate means "service no longer depends only on tile drainage", but no engine, tool or observation path reads it. For a gate the only live service reads are `theftExposureFactor` and the pasture block; the persisted field factor is dead state. Fix: either consume it (agronomy/work-rate or drainage) or remove the write and correct the documentation. A negative regression: a failed gate must not silently leave every general-service read at 1.
