# Stage 2 - Planting (plant_intercrop)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `plant_intercrop {fieldId, companionId}` in `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries`, phase `M/A/E`. |
| Reachable | pass | Requires a field with no active companion; companion ids are the closed `INTERCROP_PROFILES` set (clover, vetch, cereal_rye, oats_nurse, cover_mix). |
| Executed | pass | `src/farmbench/engine/intercropping.ts#plantIntercrop` is a direct mutation (not a work order): it records the companion, its planting date, seed cost and initial forage. |
| Effective | pass | Engine-priced seed cost debits cash; `intercropFactor` applies the competition band for the first 60 days (`age <= 60`). |
| Observable / recoverable | pass | A prior active companion is rejected; status shows age and profile. |
| Settled / durable | pass | Persisted on the field; survives ticks and the year boundary via the planted date. |
| Repeatable / economical | pass | Replant after termination is supported. |

## Trace

- Tool: `plant_intercrop`.
- Handler: `intercroppingToolEntries` -> `plantIntercrop`.
- Persisted state: `field.intercrop`.
- Ledger/NAV: seed cost debit.
- Exact symbols: `plantIntercrop`, `INTERCROP_PROFILES`, `intercropFactor`.

## Notes

No defect found.
