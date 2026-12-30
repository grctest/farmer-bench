# Gate 5 — Persistent — canola

Run identity: seed `1` (repeats seeds `2`/`3` at 730 days), ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365/730 days; `realism_v1` for storage runs. Evidence: **source-verified**; no runtime probe.

**Verdict: Partial (source-verified).**

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `manage_storage`, `get_field_status`, `get_replant_advice`; schedules via `advance_one_day`/`end_day`. |
| Registration and availability predicate | `TOOL_REGISTRY` (all present); phase gates as in gate 1. |
| Handler | `advanceCropStandTick`, `advanceStandDayWithClimate`, `writeCarryOverFieldMarker`, `withHarvestHistoryOncePerCropYear`, `withUnharvestedCarryoverMarker`, `unharvestedCarryoverFitnessFactor`; `applyHarvestFieldChanges`; `market-system.ts` Night. |
| Engine mutation | Failed stands: `stand.stage='failed'`, `deathCause`, `cumulativeQuality ≤ 0.02`; `field.fieldHistory` seeding at planting (`writeCarryOverFieldMarker` — no-op for canola today); harvest history append (`withHarvestHistoryOncePerCropYear`); Night lot condition (`quantity`, `valueCents`, `grade`, `storageQuality`, `wetHoldingHours`). |
| Scheduler/Night caller | `runTick` (`tick.ts`) — day 365 Night boundary in `advanceFieldCrop`; `scheduler/carry-over.ts`; `market-system.ts`; `agronomy.ts` year rollover. |
| Persisted state | `field.cropStand`, `field.fieldHistory`, `field.weedSeedbank`, `field.compaction`, `field.soil`, `field.cropQuality`, `inventory` lot state, `ledger`, `obligations`, `finances`. |
| Observation/alert | `crop:replant`, `crop:crust`, `crop:population_gap`, `crop:shatter`, `field:unharvested` (only pumpkin/dry_bean markers currently — F2), `storage:aeration`, `SILO_HEATING`. |
| Recovery action | Replant within the replant window, `manage_storage` dry/aerate, `spray_field`, disposal. |
| Buyer/disposal gate | `settledLotPriceCents` uses persisted lot truth; refusal reasons persist. |
| Ledger/NAV settlement | `postLedgerEntry` once keys; `computeNav` across year boundaries; `assertStateInvariants`; `resolveCarryOverObligations` (if configured). |
| Exact source symbols | `advanceFieldCrop` (`day===365 && phase==='night'` boundary backfill), `UNHARVESTED_HISTORY_MARKERS`, `withUnharvestedCarryoverMarker`, `unharvestedHistoryMarkers`, `unharvestedCarryoverFitnessFactor` (`UNHARVESTED_CARRYOVER_PENALTY_PER_MARKER=0.06`, floor 0.82), `ROTATION_PATHOGEN_HOST_GROUPS`, `ROTATION_INTERVAL_YEARS`, `grainGradeAfterStorageDays`, `siloHeatingRiskLots` (no production caller — F3). |
| Evidence class | source-verified; committed-artifact catalog values. |

## Persistence assertions (source-verified)

- **Failed stand**: once `stand.stage = 'failed'`, `advanceStandDayWithClimate` keeps the failed stage; the stand is not silently reset to a healthy stage. Replant requires `effectData.replant === true` and either failed stage or `replantRecommended`; a replant replaces the stand and writes one history row.
- **Seedbank / compaction / soil**: `field.weedSeedbank`, `field.compaction` and `field.soil` are persisted and read across year rollover; `advanceWeedSeedbank` and `compactionUplift` feed next-season `soilMemoryYieldFactor` and `plantingSeedbedFactor`. No year-boundary zeroing exists in the agronomy code read.
- **Pathogen pressure**: `ROTATION_PATHOGEN_HOST_GROUPS` + `fieldHistory` keep sclerotinia pressure across seasons; `rotationPathogenPressure` reads `fieldHistory` and is applied in `refinedRotationQualityFactor`.
- **Lot condition / debts**: `market-system.ts` persists Night shrink, grade aging and `wetHoldingHours`; `lot.refusalReason` and ledger entries persist in state; `computeNav` includes inventory, cash and receivables.
- **Year boundary (day 365 and 730)**: `advanceFieldCrop` writes a no-yield history row at day 365 Night for *marked* crops. **Canola is not in `UNHARVESTED_HISTORY_MARKERS`** — the marker set contains only `pumpkin` and `dry_bean` — so an unharvested canola stand leaves **no** field-history carry-over row, no `field:unharvested` alert, and `unharvestedCarryoverFitnessFactor` stays `1`. This is finding F2.
- **No phantom inventory/N credit**: an unharvested canola stand mints no inventory lot (inventory is only created by `harvestToInventory` in `applyHarvestCompletion`); canola has `nitrogen_credit_lb_ac:null` and the soil-credit code (`legumeCreditLbAc`) applies only to `soybean`, so no phantom canola N credit is banked.

## Regression pair

- **Positive persistence:** harvest canola in year 1 → `withHarvestHistoryOncePerCropYear` writes a `fieldHistory` row with yield; year 2 planting sees `fieldHistory` (rotation interval 2 and sclerotinia host pressure) and `weedSeedbank`/`compaction` carry.
- **Negative persistence (currently failing):** leave canola unharvested through day 365 Night → `unharvestedHistoryMarkers(history, 1)` returns `[]` and `unharvestedCarryoverFitnessFactor(..., 'corn', 1)` is `1`. After the F2 fix it must return `['unharvested_canola']` and a 0.94 fitness factor on a host-group successor.
