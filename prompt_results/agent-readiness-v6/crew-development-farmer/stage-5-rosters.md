# Stage 5 - Rosters (standing duties, rounds, attendance)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_workforce {roster, run_round, gaps}` registered once. |
| Reachable | pass | Requires an employed worker. |
| Executed | pass | `src/farmbench/engine/workforce.ts#setStandingDuty` records a duty; `#advanceStandingDuties` materializes completions at Night inside `advanceDelegationNight`/`createLaborSystem`, including owner-only farms. |
| Effective | pass | Duty completions use `nextDutyCompletionId` plus a lastDoneDay/interval guard, so a same-day replay cannot double-complete (resolved CW-03); notices use `uniqueNoticeId`. |
| Observable / recoverable | pass | Overdue duties alert; retry after a miss is supported without duplicate completion. |
| Settled / durable | pass | Duties persist and are validated by `src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState`. |
| Repeatable / economical | pass | Daily rounds repeat. |

## Trace

- Tools: roster/run_round/gaps.
- Engine: `setStandingDuty`, `advanceStandingDuties`.
- Night caller: `advanceDelegationNight`, `createLaborSystem`.
- Persisted state: standing duties and completion records.
- Observation/alert: duty alerts.
- Ledger/NAV: wages for hands.
- Exact symbols as above.

## Notes

No defect found.
