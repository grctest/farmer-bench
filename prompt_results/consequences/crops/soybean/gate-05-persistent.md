# Gate 5 — Persistent

**Verdict: Partially functional.** Soil N, seedbank, pathogen pressure, compaction, lot moisture/grade and receivables survive tick/phase/year boundaries. The unharvested soybean carry-over marker does not (F2).

Evidence class: `source-verified`.

## Required trace tuple

| Element | Evidence | Symbol | Evidence |
|---|---|---|---|
| Public tool/action | `harvest_field`, `plant_field`, `manage_storage`, `end_day` | `fieldWorkToolEntries`, `storageToolEntries` | source-verified |
| Handler | `advanceFieldCrop` boundary backfill; `writeCarryOverFieldMarker`; `grainNightShrinkLoss`; `grainGradeAfterStorageDays` | `crop-completion.ts:1934`, `scheduler/carry-over.ts:33`, `drying.ts:803`, `crop-quality.ts:3022` | source-verified |
| Scheduler / Night | day 365 Night boundary; each tick's soil/storage pass | `runTick` | source-verified |
| Persisted state | `fieldHistory` (4-year bounded), `soil`, `weedSeedbank`, `compaction`, `cropStand`, `inventory` lot moisture/grade/storageQuality, `ledger`, `receivables` | `FarmState` | source-verified |
| Observation | `get_field_status`, `get_inventory`, `get_nav_breakdown` | `buildObservation` | source-verified |
| Recovery | `manage_storage`, `plant_field` | Gate 7 | source-verified |
| Buyer gate | `assertLotSaleable` | `elevator.ts:408` | source-verified |
| Ledger / NAV | spoilage write-down; NAV via `computeNav` | `scoring.ts:1141` | source-verified |

## Boundary assertions

- **Soil N credit:** written to `field.soil` at harvest; persists across ticks and seasons because `soil` is part of the field record and is not reset at year rollover.
- **Weed seedbank & compaction:** stored on `field`; `advanceWeedSeedbank` and compaction uplifts persist.
- **Pathogen pressure:** computed from bounded `fieldHistory` (4 seasons); persists for four years.
- **Lot moisture/grade:** `grainGradeAfterStorageDays` degrades `grade`; `grainNightShrinkLoss` reduces quantity; `mycotoxinRiskIndex` rises with hours. All persisted on `inventory[]`.
- **Unharvested stand:** `advanceFieldCrop` at day 365 Night calls `writeCarryOverFieldMarker(field, stand.cropId, yearIndex)` (`crop-completion.ts:1937`). For soybean this is a no-op because `unharvestedHistoryMarkerForCrop('soybean') === undefined` (F2): no no-yield row, no `unharvestedCarryoverFitnessFactor` haircut (returns 1), no `field:unharvested` notice. The stand object itself remains on the field and blocks a new planting (`FIELD_OCCUPIED` / `REPLANT_REQUIRED`) — it never becomes phantom inventory or a phantom N credit.

## Year-boundary checks

- **No phantom inventory/credit:** harvest is the only writer of `inventory` lots and the legume N credit; an unharvested stand therefore mints neither.
- **No silent reset:** seedbank, compaction, soil N, receipts and lot conditions are all field/inventory properties that survive `yearIndex++`.
- **History bound:** `assertHistoryAndGradedLots` rejects `fieldHistory.length > 4`, duplicate/out-of-order years, and invalid yields (`invariants-extra.ts:2629`).

## Positive / negative checks

- **Positive:** at day 365/730 a prior soybean harvest's soil N and field history still read back; a stored wet lot's grade has decayed.
- **Negative (F2):** an unharvested soybean stand at day 365 writes no history row and no unharvested notice; `unharvestedCarryoverFitnessFactor` stays 1.
