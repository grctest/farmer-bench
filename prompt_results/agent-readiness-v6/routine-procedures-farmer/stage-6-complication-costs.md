# Stage 6 — Complication costs (Partially functional)

Complications post real cash and withdrawal, but the follow-up deadline is not observable.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Executed | Pass | source-verified | complication branch of `applyRoutineProcedure` posts an extra ledger entry and calls `recordTreatment` |
| Effective | Pass | source-verified | `COMPLICATION_WITHDRAWAL_DAYS` sets withdrawal; health/condition loss applied |
| Observable | Fail | source-verified | `followUpDueDay` set at `routine-husbandry.ts:268`, no reader (source-verified) |
| Recoverable | Partial | source-verified | `treat` action exists and is named by skill rejection, but no due-date alert triggers it |

## Trace

`COMPLICATION_WITHDRAWAL_DAYS` and `COMPLICATION_HEALTH_LOSS` govern the complication effect; `followUpDueDay = clock.day + COMPLICATION_WITHDRAWAL_DAYS` is written to the record. No alert slice consumes it (`observe-alerts.ts` has no procedure-follow-up branch) and no status tool names the due follow-up.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Complication posts cash + withdrawal | source-verified | `engine/routine-husbandry.ts#applyRoutineProcedure` |
| Follow-up deadline unobserved | source-verified | `followUpDueDay` 2 matches only |

Finding RP-02 (medium). No runtime probe.
