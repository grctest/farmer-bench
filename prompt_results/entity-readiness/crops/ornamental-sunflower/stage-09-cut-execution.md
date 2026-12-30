# Stage 09 — Harvest execution, stem/bunch units and quality

**Stage verdict:** Partially functional (F-08 Medium, F-01 High).
**Evidence class:** source-verified. No runtime probe.

## Scope

Verify the cut requires a crop-scoped flower cutter plus crew hours, mints an
integer bunch lot with persisted florist grade, debits nutrients on a bunch
basis, rolls back on rejection, and cannot be spoofed by a caller grade.

## Trace

| Element | Detail | Evidence |
|---|---|---|
| Public tool | `harvest_field` (`src/farmbench/tools/registry/field-work.ts`, order 17, phase `*`) → `createHarvestWorkOrder` in `src/farmbench/tools/registry-work-order-harvest.ts` | source-verified |
| Gate | `flowerStandHarvestReady` (stage/window/cuts) → else `CROP_NOT_MATURE`; trafficability; priced catalog crop; `harvestWindowBlock` (n/a for months) | source-verified |
| Crew gate | `handHarvestLabourRequirementForCrop('sunflower_flowers')` = {crewSize 3, 8 h/ac, 32,000 c/ac}; `handHarvestCrewCovers` otherwise returns `QUEUED` with `HAND_HARVEST_CREW_REQUIRED` | source-verified |
| Machine gate | `machine-capability.ts` requires a bound machine/header whose `capabilities` include `harvest` and whose `crop_scope` includes `sunflower_flowers` (`flower_cutter`); a grain combine header is refused with `IMPLEMENT_INCOMPATIBLE` | source-verified |
| Handler | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` → `#applyFlowerHarvestCompletion` | source-verified |
| Lot mint | `src/farmbench/engine/harvest.ts#harvestToInventory` with id `FL-${order.id}`, `unit: 'bunch'`, quantity rounded to an integer (`Math.round`), `grade` from `harvestQualityOverlay`, `moisturePct: null`, `testWeight: null`, `handlingClass: 'ornamental'`, `flowerQuality` snapshot | source-verified |
| Grade | `src/farmbench/engine/flower-quality.ts#evaluateFlowerQuality` / `#flowerHarvestGrade` from persisted stand health (cumulative quality, infection, hail, frost, water stress, delayed days, flowering heat) | source-verified |
| Cooling gate | `flowerCoolingGate(state)` (existence) before settlement; no **capacity** gate (F-08) | source-verified |
| Labour | `src/farmbench/engine/labor.ts#postFlowerCutLabour` (employed worker, cut gloves PPE, shift cap, field-scoped key) + `flowerCutHoursValueFactor` | source-verified |
| Nutrient debit | `settleCropNutrientsAtHarvest` on `flowerBunchesToPounds` (1.2 lb/bunch), `yieldUnit: 'lb'` | source-verified |
| Cut reset | non-final cut resets stand to `planted`, GDD 0, quality 1, `cutsThisYear++`; final cut clears the stand and writes field history | source-verified |
| Summary | `src/farmbench/engine/harvest-summary.ts#upsertHarvestSummary` row with `unit: bunch`, `bushels: 0` | source-verified |
| Rollback | throw/refusal before `harvestToInventory` mints nothing; a refused posting leaves the stand intact and the order queued | source-verified |
| Caller grade | ignored — grade comes only from `evaluateFlowerQuality` | source-verified |
| Zoned path | `src/farmbench/engine/crop-zone-commit.ts` mints `-cutN` lots with `cutNumber`, same overlay and gates | source-verified |
| Ledger / NAV | cut labour posts `labor` debit / `cash` credit when no worker posting; lot value is book value for inventory NAV | source-verified |

## Verified reality

- A real cut needs a `flower_cutter` + crew; a combine/grain header is refused.
- The lot is an integer bunch lot with persisted grade, unique id, no
  bushel/lb conversion, nutrients debited on a stem/bunch basis.
- Rejected work does not mint a lot; a caller cannot claim grade a.
- The cut uses a serviceable cooler but not its capacity (F-08), and storm
  damage is not among the grade inputs (F-01).

## Findings

- F-08 (Medium) — no cooler capacity gate at cut.
- F-01 (High) — storm/rain/wind not in grade.
