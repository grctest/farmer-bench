# Gate 5 - Persistent

Verdict: **Functional.** Failed stands, field history, holding state, sample/chilled lots and receivables survive the year boundary; a new crop year inherits the pumpkin legacy.

Audit identity: seed 1, standard ruleset, 730-day reasoning for year-boundary
claims, full observability, herd livestock detail, baseline perturbation,
standard difficulty, pragmatist stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `manage_storage`, `sell_spot` |
| Registration and availability predicate | standard |
| Handler | `crop-completion.ts`; `crop-completion-harvest.ts`; `advanceStoredCropQuality` |
| Engine mutation | history rows, stand, lot storage record, ledger |
| Scheduler/Night caller | `clock.ts#advancePhase`; Night |
| Persisted state | `fields[]`, `inventory[]`, `ledger.postings` |
| Observation/alert | failed status; holding alerts |
| Recovery action | replant/terminate, re-cool, dispose |
| Buyer/disposal gate | grade gates |
| Ledger/NAV settlement | `computeNav` includes lots and growing crops |
| Source symbols | `clock.ts#advancePhase`; `field-history.ts#withFieldHistory`; `phenology.ts#advanceCropStandTick`; `UNHARVESTED_HISTORY_MARKERS` includes `pumpkin: 'unharvested_pumpkin'` |
| Evidence class | source-verified |

| State | Survives day 365 | Mechanism |
|---|---|---|
| Failed pumpkin stand | Yes until replant/terminate | failed stand returned unchanged |
| Unharvested pumpkin marker | Yes, and it propagates to a successor pumpkin | `UNHARVESTED_HISTORY_MARKERS.pumpkin` -> `unharvestedCarryoverFitnessFactor` (0.06 marker, floor 0.82) |
| Weed seedbank | Yes | `soil.ts#advanceWeedSeedbank` |
| Holding/chilling/grade state | Yes | lot `storageQuality` persists; Night ages it |
| Receivables/debts | Yes | ledger; `computeNav` |

Pumpkin is the positive contrast to sunflower: its unharvested field is marked and penalizes the next planting, while sunflower's is not.
