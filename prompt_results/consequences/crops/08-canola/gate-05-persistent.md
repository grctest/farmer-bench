# Gate 5 - Persistent

Verdict: **Functional.** Failed stands, seedbank, rotation pressure, lot condition and receivables survive ticks, phases and the year boundary.

Audit identity: seed 1, standard ruleset, 730-day reasoning for year-boundary
claims, full observability, herd livestock detail, baseline perturbation,
standard difficulty, pragmatist stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `manage_storage`, `sell_spot` |
| Registration and availability predicate | standard |
| Handler | `crop-completion.ts#applyPlantCompletion`; `crop-completion-harvest.ts#applyHarvestCompletion` |
| Engine mutation | history rows, seedbank, stand, lot, ledger |
| Scheduler/Night caller | `clock.ts#advancePhase`; `market-system.ts` Night |
| Persisted state | `fields[]`, `inventory[]`, `ledger.postings`, `scheduled[]` |
| Observation/alert | failed status; storage alerts |
| Recovery action | replant/terminate, rotation, aeration |
| Buyer/disposal gate | grade gates |
| Ledger/NAV settlement | `computeNav` includes lots and growing crops |
| Source symbols | `clock.ts#advancePhase`; `field-history.ts#withFieldHistory` (four-season slice); `phenology.ts#advanceCropStandTick` (failed stand unchanged); `market-system.ts` Night |
| Evidence class | source-verified |

## Persistence

| State | Survives day 365 | Mechanism |
|---|---|---|
| Failed canola stand | Yes until replant/terminate | `advanceCropStandTick` returns failed unchanged; `applyPlantCompletion` requires a replant order |
| Unharvested mature stand | Yes | no year-rollover clear in `advancePhase` |
| Weed seedbank | Yes | `soil.ts#advanceWeedSeedbank` |
| Rotation pressure | Yes | four-season `fieldHistory` |
| Lot moisture/grade/storage loss | Yes | Night aging; `grainGradeAfterStorageDays` |
| Receivables/debts | Yes | ledger; `computeNav` |

An unharvested canola stand mints no phantom lot or N credit: the N credit is keyed to the preceding crop at termination/harvest, and no lot exists until harvest.
