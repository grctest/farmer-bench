# Stage 4 - Tending

Scouting, spraying, fertilising, irrigation and amendment status. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `scout_field` (field_work, `*`), `spray_field` (`M/A/E`), `fertilise_field` (`M/A/E`), `irrigate_field` (`M/A/E`), `get_amendment_status` (`*`, read-only) each registered once | `field-work.ts:369,469,588,698`; `soil-amendments.ts:85` | source-verified | Pass |
| Reachable | Actions are `M/A/E` and available from opening; field existence and capability gates return specific domain codes | `#fieldWorkToolEntries` | source-verified | Pass |
| Executed | Operations route to the real handlers that create or complete work orders; completion flows through `applyCropWorkOrderCompletion` / `applyFieldOperationCompletion` | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | source-verified | Pass |
| Work window | Scheduler and labour both gate orders through `workWindowGateForOrder`, so spray/fertilise/irrigate respect weather windows and night-work rules | `src/farmbench/engine/scheduler/index.ts:628-630`; `src/farmbench/engine/labor-system.ts:591`; `src/farmbench/engine/work-windows.ts#workWindowGateForOrder` | source-verified | Pass |
| Label gates | Spray tickets are evaluated by `applySprayLabelChecks`; per-zone blocks added by `checkZoneSprayBlocks`; the default blocking set is PHI, REI, PLANT_BACK, BUFFER, CROP_UNLABELED, with strict mode adding stage, pollinator, rate/annual cap, RUP certification, wind, drift, rainfast and inversion | `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`, `#BLOCKING_LABEL_REASONS`, `#STRICT_BLOCKING_LABEL_REASONS` | source-verified | Pass |
| Effective - amendment uptake | Active amendments multiply the crop nutrient uptake factor, clamped by `MAX_AMENDMENT_UPTAKE_FACTOR` | `src/farmbench/engine/soil-amendments.ts#amendmentUptakeFactor`; `src/farmbench/engine/agronomy.ts:1795` | source-verified | Pass |
| Effective - amendment water | Active amendments raise the water-holding factor by a bounded uplift (max +0.3) | `soil-amendments.ts#amendmentWaterFactor`; `agronomy.ts:1969` | source-verified | Pass |
| Effective - slow N | Amendment nitrogen credit is applied per tick through `amendmentNitrogenCreditPerTick`, sourced from `amendmentNitrogenCredit` | `src/farmbench/engine/crop-nutrients.ts#amendmentNitrogenCreditPerTick`; `agronomy.ts:1391` | source-verified | Pass |
| Effective - cover competition | A standing companion multiplies the quality path by `intercropFactor` (competition only in the first 60 days, floor from the profile) | `src/farmbench/engine/intercropping.ts#intercropFactor`; `agronomy.ts:1797` | source-verified | Pass |
| Observable | Pest/decision projections are labelled advisory vs persisted; amendment status reports factors; resistance feedback is published after a pass | `lat.md/tools.md#Observations`; `soil-amendments.ts:85` | source-verified | Pass |
| Rejections | Label/window refusals are domain codes with reasons, not harness errors; a refused order leaves state unchanged | `work-order-label-checks.ts`; `src/farmbench/engine/tool-codes` taxonomy | source-verified | Pass |

## Notes

- `graze_cover_crop` exists but is out of scope for this no-livestock persona; nothing in this stage requires it (source-verified entries).
- The amendment factors are consumed by the same agronomy tick that settles uptake, so they are not a display-only overlay (source-verified).
