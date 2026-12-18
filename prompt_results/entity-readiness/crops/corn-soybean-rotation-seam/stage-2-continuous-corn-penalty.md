# Stage 2 — Continuous-corn penalty

**Claim under test:** `continuousCornYieldFactor` applies the documented 5, 10 and
15% penalties only for consecutive corn and releases when soybean intervenes.

**Result: Partially functional.** The ladder exists and is correct, and it is wired
into the *unzoned* harvest path. In the default `realism_v1` single mode, every field
carries zones (`lat.md/crops.md#Crops and soil`; `scenario.ts#buildOpeningStripZonesForField`),
and the scheduler routes zoned harvests exclusively through the zoned D/E commit,
skipping the whole-field completion that carries the ladder. **RS-A (High).**

Evidence class: **source-verified** (no runtime probe; the impossibility of reaching
the ladder on the default path is derived from the control flow, not from a run).

## End-to-end trace

| Gate | What was checked | Source symbol | Evidence |
|---|---|---|---|
| Exposed | No dedicated penalty tool. The mechanic is reached through the registered `harvest_field` work-order tool (`field_work`, action `harvest`, phase `'*'`) and observed through `get_field_status` / `get_observation`. | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `src/farmbench/tools/registry.ts#providerVisibleTools` | source-verified |
| Reachable | A mature corn stand with a bound/queued harvest work order is reachable in any interactive phase. `closedWindowBlock` and `createHarvestWorkOrder` gate trafficability, maturity and header binding. | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`harvest_field` invoke); `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` | source-verified |
| Executed — **unzoned path only** | `applyHarvestCompletion` calls `harvestedYield(biological, eff, 1, { fieldHistory: field.fieldHistory, cropId: crop.id })`, which calls `continuousCornFactorForHistory` → `consecutiveCornSeasons` → `continuousCornYieldFactor`. | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (~line 824); `src/farmbench/engine/yield.ts#harvestedYield`, `#continuousCornFactorForHistory`, `#consecutiveCornSeasons` | source-verified |
| Executed — **default zoned path (defect)** | `harvest` is a member of `ZONE_DE_OPS`. In the scheduler, when `deGated && deZoned` the whole-field completion (`applyCropWorkOrderCompletion`, and therefore `applyHarvestCompletion` and the ladder) is skipped; the per-zone effect is settled by `applyZoneDECommit`, whose yield comes from `zoneHarvestYieldPerAcre`. That helper applies harvest efficiency/loss/spoilage only — it has **no** `fieldHistory`/`cropId` rotation argument and never calls `continuousCornYieldFactor`. | `src/farmbench/engine/crop-zone-commit.ts#ZONE_DE_OPS`, `#isZoneDEOp`, `#applyZoneDECommit`; `src/farmbench/engine/scheduler/index.ts` night/phase completion guard `!(deGated && deZoned)` (~line 2677) and zone fan-out (~line 2657); `src/farmbench/engine/crop-zones.ts#zoneHarvestYieldPerAcre` (~line 1189) | source-verified |
| Effective | `consecutiveCornSeasons` starts at 1 and walks trailing `corn`/`corn_early` rows; `continuousCornYieldFactor` returns 1, 0.95, 0.90, 0.85 for the 1st/2nd/3rd/4th+ corn. A soybean row breaks the trailing streak, returning 1. This is correct **where the helper is called**, but the call is absent on the default zoned path. On zoned fields a different, stronger rotation multiplier reaches yield indirectly through `refinedRotationQualityFactor` and `zonedRotationPenaltyFactor` in agronomy's `managementQuality` (roughly 0.97×0.96 for a second corn year, compounding further for later years), so the published 5/10/15 ladder is neither the value nor the formula the agent gets. | `src/farmbench/engine/yield.ts#CONTINUOUS_CORN_YIELD_PENALTY_PCT`, `#continuousCornYieldFactor`; `src/farmbench/engine/agronomy.ts` `managementQuality` (~line 2035–2046); `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`; `src/farmbench/engine/field-history.ts#zonedRotationPenaltyFactor` | source-verified |
| Observable / recoverable | `get_field_status` discloses the bounded history from which the streak is derivable, and the plant tool warns on a short interval. The harvest explain block folds the rotation factor into aggregate `qualitySplit.damagePct` via its own `harvestedYield(..., {fieldHistory, cropId})` call but emits no named `continuous-corn` limiter (RS-F, Low). | `src/farmbench/tools/registry/observability.ts` field view; `src/farmbench/engine/observe-views.ts#harvestExplainView` | source-verified |
| Settled / durable | The ladder changes the harvested bushels and therefore the graded lot value at `harvestToInventory`; soil N/P/K later feed `scoring.ts#soilQualityCents`. On the zoned path the lot is minted by `harvestZone` from the un-laddered yield. | `src/farmbench/engine/harvest.ts#harvestToInventory`; `src/farmbench/engine/scoring.ts#soilQualityCents`; `src/farmbench/engine/crop-zones.ts#harvestZone` | source-verified |
| Repeatable / economical | The streak logic is history-bounded (four seasons) and repeats for any number of cycles. Whether the 5–15% haircut is economically decisive was not run. | `src/farmbench/engine/yield.ts#consecutiveCornSeasons` | source-verified |

## Evidence matrix

| Claim | Symbol | Evidence class |
|---|---|---|
| 5/10/15% ladder correct | `yield.ts#CONTINUOUS_CORN_YIELD_PENALTY_PCT`, `#continuousCornYieldFactor` | source-verified |
| Soybean breaks the streak | `yield.ts#consecutiveCornSeasons` (breaks on non-corn) | source-verified |
| Ladder wired at whole-field harvest | `crop-completion-harvest.ts#applyHarvestCompletion` → `yield.ts#harvestedYield` | source-verified |
| Default zoned harvest bypasses the ladder | `crop-zone-commit.ts#ZONE_DE_OPS`, `#zoneHarvestYieldPerAcre`; `scheduler/index.ts#!(deGated && deZoned)` guard | source-verified |
| Zoned path still penalizes rotation (different formula) | `agronomy.ts#managementQuality` via `refinedRotationQualityFactor` + `zonedRotationPenaltyFactor` | source-verified |
| No itemized limiter for the penalty | `observe-views.ts#harvestExplainView` (aggregate only) — RS-F, Low | source-verified |

## Finding

**RS-A (High).** The advertised continuous-corn yield ceiling is dead on the default
path. Exact file/symbol fix and positive/negative regressions:
[findings-and-fixes.md](findings-and-fixes.md).
