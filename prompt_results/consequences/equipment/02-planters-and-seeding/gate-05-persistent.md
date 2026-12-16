# Gate 5 - Persistent

| Trace field | Evidence |
|---|---|
| Public tool/action | none; year rollover |
| Persisted state | `cropStand` history, `FieldState.fieldHistory` (four seasons), planter `calibrationDays`, condition, hours, odometer, seed-lot stamps. |
| Year-boundary | `field-history.ts#withFieldHistoryOncePerCropYear`; failed stands remain identifiable and replantable; `unharvestedCarryoverFitnessFactor` carries an unharvested stand into the successor. |
| Clamps | history bounded to four seasons; carryover fitness floored. |
| Observation | rotation and carryover hints in field status. |
| Recovery | next-season planting choice. |
| Buyer/disposal gate | successive lot provenance. |
| Ledger/NAV | no reset posting. |
| Exact source symbol | `field-history.ts#unharvestedCarryoverFitnessFactor`; `crop-completion.ts#applyPlantCompletion` |
| Evidence class | source-verified |

**Verdict: PASS.** No silent reset of calibration, wear, stand failure or
compaction at day 365.
