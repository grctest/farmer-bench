# Stage 5 - Management practices

## Verdict

**Fully functional.** The same practice levers as corn apply to `corn_early` and are consequential: 33,500 seeds/ac with 0.955 stand, depth/downforce, 53 L/ha planting operations, no-till refusal of tillage, mulch residue credit (the hybrid is in the bonus set), spray calibration and bee-hazard yield. No finding specific to this stage.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Seeding | 33,500 seeds/ac, 0.955 stand, 53 L/ha FS25 reference | `src/farmbench/catalog/data/crops/corn_early.json` | source-verified |
| Population | Planter population factor enters yield potential | `src/farmbench/engine/yield.ts#yieldPotential` | source-verified |
| Depth/downforce | Depth optimum with per-inch loss; downforce persisted | `src/farmbench/engine/timing-curves.ts`, `createCropStand` | source-verified |
| Tillage | No-till forbids `till`/`plow` with a named reason | `src/farmbench/engine/tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS` | source-verified |
| Mulch | `corn_early` is in `MULCH_BONUS_CROPS` and consumed at planting | `src/farmbench/engine/timing-curves.ts#MULCH_BONUS_CROPS`, `src/farmbench/engine/crop-completion.ts` | source-verified |
| Spray practices | Calibration/overlap and PHI/REI gates | `src/farmbench/tools/registry/field-work.ts`, `src/farmbench/engine/work-windows.ts` | source-verified |
| Bee hazard | Spraying flowering crop beside hives applies 0.88 yield factor | `src/farmbench/engine/crop-completion-harvest.ts#beeHazardYieldFactor` | source-verified |
| Header matching | A non-covering header prices an 18% loss + dockage | `src/farmbench/engine/harvest.ts#headerMismatchOutcome` | source-verified |
| Recoverability | Blocked work names the enabling tool and leaves state unchanged | planting/harvest entries | source-verified |

## Trace

The hybrid has no separate practice model; it shares the corn row-crop machinery, tillage and residue systems. The only hybrid-specific detail is that its shorter window means a late field pass is more likely to collide with the harvest window.

## Findings

None specific to this stage.
