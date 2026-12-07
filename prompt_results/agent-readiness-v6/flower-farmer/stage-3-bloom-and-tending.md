# Stage 3 — Bloom and tending (flowering stage, pest, irrigation, heat)

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `scout_field`, `spray_field`, `irrigate_field`, `manage_greenhouse`, `release_beneficials` registered | `src/farmbench/tools/registry-work-orders.ts`, `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` |
| Reachable | Pass | flowering stage reached via `stageForGdd` | `src/farmbench/engine/phenology.ts#stageForGdd` |
| Executed | Pass | work orders complete through `applyCropWorkOrderCompletion` | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Effective | Pass | flowering heat rule exists for both flower ids and is routed by `floweringHeatGroup` | `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES:682-695`, `src/farmbench/engine/crop-zones.ts#floweringHeatGroup:1507-1509` |
| Observable/recoverable | Partial | label/REI gates and alerts are generic, not flower-specific | `src/farmbench/engine/application-constraints.ts` |
| Settled/durable | Pass | quality accumulates on the stand | `src/farmbench/engine/phenology.ts#dailyQualityProduct` |
| Repeatable/economical | Not verifiable | no calibrated flower input response | `src/farmbench/engine/yield.ts:215-216` |

## Trace
- **Tool/schema:** tending tools accept field id, product id, and dated work-order args.
- **Registration/availability:** all registered; no flower-only tool.
- **Handler:** spray/irrigate create work orders; scheduler activates them.
- **Engine mutation:** `fieldPestQuality`, `dailyQualityProduct`, and the flowering heat factor modify stand quality/yield.
- **Scheduler/Night caller:** `runScheduler`, Night agronomy tick.
- **Persisted state/invariants:** stand `cumulativeQuality`, `qualityHistory`.
- **Observation/alert:** pest/water/heat alerts are generic.
- **Ledger/NAV:** input and labor charges post to ledger.
- **Source symbol:** `src/farmbench/engine/crop-zones.ts#floweringHeatGroup`.

## Note on AUD-02
The prompt's "still open" note says the flower heat branch is missing. In current source it is present: `FLOWERING_HEAT_RULES` carries `cut_flowers` (30 C) and `sunflower_flowers` (32 C) rows (`timing-curves.ts:682-695`) and `floweringHeatGroup` returns them for `isFlowerCropId` (`crop-zones.ts:1507-1509`). `flowerHarvestGrade` consumes the same table (`flower-quality.ts:59-66`). **AUD-02 is resolved on the source side**; it is not re-reported as open.

## Stage verdict
**Partially functional.** Bloom heat/pest/water mechanics are live and flower ids are calibrated into the heat rule, but flower-specific tending guidance and calibrated input response are absent.
