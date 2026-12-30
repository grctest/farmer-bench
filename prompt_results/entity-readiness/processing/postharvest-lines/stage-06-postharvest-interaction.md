# Stage 06 — Postharvest interaction

## Stage verdict

**Pass.** The batch grade and economics read the raw lot's persisted quality and the installed line's profile. There is no caller label, price or quantity channel. The only caveat is a line-kind scope leak: the four produce lines accept flower lots (and `flower_grading` accepts only flowers), which interacts badly with the line economics reported in stage 09.

## Evidence matrix

| Gate | Check | Evidence | Class |
|---|---|---|---|
| Exposed | Raw lot quality fields used | `postharvestProduceGrade` (`postharvest.ts:108-125`) reads `lot.storageQuality.storageLossPct`, `lot.bruisePct`, `lot.storageQuality.chillingPct`; none is caller-supplied | source-verified |
| Exposed | Line profile used for the batch | `processHarvestLot` reads `POSTHARVEST_LINES[line.kind]` for `capacityKgPerDay`, `labourMinutesPerKg`, `energyCentsPerKg`, `valuePremiumPct`, `trimLossPct`, `grade` (`postharvest.ts:520-525, 606-647`) | source-verified |
| Reachable | Raw lot must be an installed-line lot | The line is resolved from `extendedSystems.postharvest.lines`; the lot from `state.inventory`; empty/invalid inputs fail (`postharvest.ts:508-533, 567-583`) | source-verified |
| Executed | Grade is derived, not accepted | `grade: flowerLot ? (lot.grade ?? lot.storageQuality?.flowerQuality?.grade ?? 'florist_c') : postharvestProduceGrade(lot, profile.grade)` (`postharvest.ts:665-671`); no `grade` argument is read | source-verified |
| Effective | Persisted storage/bruise/chill caps grade | `postharvestProduceGrade`: `eff = max(storageLossPct, bruisePct/100, chillingPct/100)`; `chilled` when chilling dominates, `C` at >=0.25, `B` at >=0.10, else line grade (`postharvest.ts:108-125`) | source-verified |
| Effective | Pre-processing grade is preserved | `preProcessingGrade: lot.grade ?? null` (`postharvest.ts:671`) | source-verified |
| Effective | Storage quality carried for flower lots | `storageQuality: lot.storageQuality` copied only for flower lots (`postharvest.ts:672-674`) | source-verified |
| Effective | Line kind scope | `line.kind === 'flower_grading' && !flowerLot` → `NON_ORNAMENTAL_LOT` (`postharvest.ts:576-579`); there is no inverse guard, so a flower lot can run through `wash_pack`/`hydro_cooler`/`forced_air_cooler`/`grader_sizer` | source-verified |
| Effective | Processing window | `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` prunes the `processedKg` ledger in `pruneProcessedDays` (`postharvest.ts:306-337`), so capacity counters are day-scoped | source-verified |
| Observable | Result reflects derived lot | `process_harvest_lot` returns the new `lotId` (`crop-animal-expansion.ts:119-130`); `get_inventory`/`get_postharvest_status`/observation expose the lot's grade, age and shelf life | source-verified |
| Settled / durable | Premium and grade persist | `gradedLot` carries `valueCents`, `grade`, `preProcessingGrade`, `storageQuality`, `gradedAt*`, `gradedShelfLifeDays`, `sourceLotId` (`postharvest.ts:660-679`); persisted through tick and sale gate | source-verified |
| Invariants | Graded stamps and ids survive | `assertHistoryAndGradedLots` (`state/invariants-extra.ts:2619-2710`) validates dates, shelf life and unique ids after dispatch/tick | source-verified |

## End-to-end trace

| Trace point | Exact source |
|---|---|
| Public tool | `process_harvest_lot` (`crop-animal-expansion.ts:109`) |
| Schema | `lot_id`/`lotId`, `lineId`, `action`; no `grade`, `price`, `quantity`, `storageLossPct` or `bruisePct` key |
| Registration / availability | `field_work`, phase `M/A/E`, no prerequisite; one entry |
| Handler | `crop-animal-expansion.ts:113-135` |
| Engine mutation | `processHarvestLot` (`postharvest.ts:508-757`); `postharvestProduceGrade` (`:108`) |
| Scheduler / Night | Synchronous mutation; Night writes down only through `advancePostharvestNight` (`labor-system.ts:567`), never re-grades |
| Persisted state | `GradedLotState` fields; `postharvest.processedKg`; `finance.cashCents`; ledger |
| Invariants | `state/invariants-extra.ts:168-191, 2619-2710` |
| Observation / alert | `get_postharvest_status.gradedLots`, `buildObservation.postharvest.gradedLots`, shelf-life alerts |
| Ledger / NAV | labour/utilities/cash + inventory/other_income premium (`postharvest.ts:690-719`) |
| Exact symbols | `postharvestProduceGrade` (`postharvest.ts:108`), `harvestGradeForCrop` (`crop-quality.ts:2922`, harvest-side grade), `publishedTestWeightBandForCrop` (`crop-quality.ts:2853`, harvest-side test weight) |

## Notes

- `harvestGradeForCrop` and `publishedTestWeightBandForCrop` are harvest-side; they feed the raw lot's `grade`/quality before processing, and `processHarvestLot` consumes the persisted result rather than re-deriving harvest grade from caller fields.
- The remediation note that PH-02/PH-04 drift remained is stale: `postharvestProduceGrade` has no caller price argument and reads stored quality only.
- **F-04 (Medium):** the missing inverse line-kind guard allows ornamental flower lots through the four produce lines. Together with F-03 this creates a profitable cross-line path while the dedicated `flower_grading` line loses money.

