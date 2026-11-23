# Stage 5 — Live callers

## Question

Find every live caller of `burnFactorsForSoil` and `spatialNutrientSprayThresholdTable` (and the other named helpers); are they reached from a tool-driven work order or only from tests and benches?

## Intended contract (docs)

`lat.md/spatial-internals.md#Cell nutrient and spray health` (line 47) and `lat.md/engine-support.md#Zone commits and spatial health` (line 57) name the helpers as the live per-cell/zone path. `lat.md/tool-domains.md#Work-order tools` (lines 25–29) describes the work-order handlers that reach them. The instruction "a published helper with no caller is a finding" governs this stage.

## What works

- `burnFactorsForSoil` — **live**: `crop-nutrients.ts:22,257` (legacy scalar, reached from agronomy yield) and internal `spatial-nutrients-spray-health.ts:385`.
- `SPRAY_OVER_RATE_TRIGGER` / `sprayDamageForDeposit` — **live**: `crop-operations.ts:48-50,710-713`.
- `qDayRollup` — **live**: `grid-tick.ts:51,652` in the Night close.
- `workedFraction` — **live but inert** (stage 4): `work-orders.ts:5,876`.
- `applyFertilizerToZones` / `applySprayToZones` / `applyLimeToZones` — **live**: `crop-zone-commit.ts:27-29,334,352,381`, reached on `ZONE_COMPLETE` from `scheduler/index.ts` for work orders created by `fertilise_field`/`spray_field`/`start_work_order`.

## What is broken or missing for an AI agent

Grep across `src/`, `scripts/`, `tests/` (workspace tree, 21:3x):

| Symbol | Production callers | Verdict |
|---|---|---|
| `spatialNutrientSprayThresholdTable` | none (only `tests/...spatial-nutrients-spray-health.test.ts:84,482`) | published, no live caller |
| `qDayForCell` | none (only test `:398,480`) | published, no live caller |
| `applyCropNutrientUptakeToCell` | none (only test `:119,120,439,468`) | published, no live caller — the documented half-burn bridge is test-only |
| `nutrientQualityByZone` | none (definition only, `:423`) | dead |
| `bufferMaskBlocked` | none (only test `:297-299,473`) | published, no live caller |
| `sprayDepositCell` (kernels.ts) | none | dead grid spray kernel |
| `applyManureToZones` | none in production; `grazing.ts#penManureZoneSpread:547` only *builds* `spreadInput` | seam without a caller |
| `lastGridTickStats` | none in production (only tests) | qDay rollup only observable in tests |

**Chain severance (probe `[evidence/probe-apply.json](evidence/probe-apply.json)`):** the tool-driven `fertilise_field` work order wrote nothing to the served zone — `zoneSoilN` stayed 95, `applicationLogs: 0` — because the order never completed: an earlier run was rejected `INSUFFICIENT_INVENTORY` (no seed-1 stock), and the final captured run (after `order_input: ok`) was rejected `PHASE_NOT_ALLOWED` (issued outside M/A/E). The N change observed in both `field.soil` and the grid layer came from scalar drift, not the order. Code confirms the structural gap: `applyFertilizerToZones` mutates `plot.soil` → `writeZonePlots:495-535` → `field.zoneSoils[zoneId]`; `zoneSoils` has no production reader except `toZonePlots:474`. Grid cells read `layers.nitrogenKgHa` (`grid-tick.ts:465`) written only at alloc (`layers.ts:109,137` via `grid-tick.ts:326`). **No path connects a work-order application to the cell burn kernel.**

**Grid non-persistence (probe `[evidence/probe-grid-identity.json](evidence/probe-grid-identity.json)`):** `ensureFieldGrid:286-348` reallocates the grid nearly every tick — `estCellsFor` computes `floor(200*809/100) = 1618` while `allocFieldGrid` allocates `ceil(200/10)*ceil(809/10) = 1620`; the identity check at `:315-320` never matches. Observed `sameObject: false` with fresh checksums and N reset from field scalars. Even if a cell were burned, its state would be wiped on the next tick.

## Fix

1. Wire `zoneSoils` → grid layers in `writeZonePlots`/`applyGridTickToState` using `zoneStripsForField`, mark those chunks dirty, and add an integration test that a completed fertilizer work order changes the covered cells' `layers.nitrogenKgHa`.
2. Fix `estCellsFor` to `Math.ceil(width/cellM)*Math.ceil(length/cellM)` (or store actual grid geometry on the entry) so per-cell truth persists (stage 3 finding F3).
3. Wire `qDayForCell`/`applyCropNutrientUptakeToCell` into the Night close or delete them and update `lat.md/spatial-internals.md`; give `spatialNutrientSprayThresholdTable()` a live tool caller; drop or connect `bufferMaskBlocked`, `nutrientQualityByZone`, `sprayDepositCell` and `applyManureToZones`.

## Evidence citations

`src/farmbench/engine/spatial-nutrients-spray-health.ts#burnFactorsForSoil:244`, `#spatialNutrientSprayThresholdTable:107`, `#qDayForCell:1113`, `#applyCropNutrientUptakeToCell:304`, `#nutrientQualityByZone:423`, `#bufferMaskBlocked:941`; `src/farmbench/engine/crop-zone-commit.ts#toZonePlots:474`, `#writeZonePlots:495`; `src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid:286-348`, `#gridTickEnabled:217`; `--seed 1` probes `probe-apply.json`, `probe-grid-identity.json`.
