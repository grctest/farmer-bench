# Stage 5 - Management practices

## Verdict

**Fully functional.** The major practice levers are implemented and consequential: seeding rate and stand fraction, depth/downforce, tillage policy (no-till refuses till/plow), mulch residue credit, spray calibration and PHI/REI checks, header matching and bee-hazard yield. No finding specific to this stage.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Seeding | Catalog 33,500 seeds/ac and 0.955 final-stand fraction; population factor enters yield potential | `src/farmbench/catalog/data/crops/corn.json`, `src/farmbench/engine/yield.ts#yieldPotential` | source-verified |
| Depth/downforce | Planting depth has an optimum (2 in) with per-inch loss; downforce is persisted on the stand | `src/farmbench/engine/timing-curves.ts` (depth curves), `createCropStand` | source-verified |
| Tillage plan | No-till forbids `till` and `plow`, strip-till forbids both, ridge forbids `plow`; a conflicting order is refused with a named reason | `src/farmbench/engine/tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS`, `#tillageSystemForbids` | source-verified |
| Mulch credit | Corn is a mulch-bonus crop; residue retention reaches soil state at planting | `src/farmbench/engine/crop-completion.ts#MULCH_BONUS_CROPS` (line 978) | source-verified |
| Sprayer practices | Calibration, overlap waste and PHI/REI windows are checked by spray tools and work windows | `src/farmbench/tools/registry/field-work.ts`, `src/farmbench/engine/work-windows.ts` | source-verified |
| Bee hazard | Spraying a flowering crop with foraging hives nearby applies `beeHazardYieldFactor` 0.88 at harvest | `src/farmbench/engine/crop-completion-harvest.ts` (line 1096) | source-verified |
| Header matching | A header that does not cover the crop prices an 18% loss and dockage | `src/farmbench/engine/harvest.ts#headerMismatchOutcome`, `src/farmbench/engine/scheduler/machine-capability.ts#headerCoversCrop` | source-verified |
| Blocked work recoverable | Refusals name the enabling tool and leave state unchanged | planting/harvest tool entries | source-verified |

## Trace

Practices are not flavor: tillage policy changes fuel, erosion and compaction and refuses incompatible passes; residue retention earns a soil bonus; a mismatched header loses grain and money; spraying bloom beside hives cuts the harvested yield. A planter population error and uneven emergence are carried on the stand (population factor), so the consequence of a badly calibrated planter is a lower stand and yield, not just a notice.

## Findings

None specific to this stage.
