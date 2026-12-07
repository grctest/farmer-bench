# Stage 5: Rosters

Whether standing duties materialize with seeded attendance inside the Night pass, including owner-only farms, overdue alerts, and retry without duplicate completion.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `manage_workforce action=roster|spray_duty|run_round|gaps` (`tools/registry/workforce.ts:92-200`). |
| Reachable | Verified | Duty needs a known task, qualified assignees, interval 1..30 and ≤ 16 duties (`engine/workforce.ts:310-363`); spray duty needs certified spray hands (`:388-429`). |
| Executed | Verified (symbol) | `advanceStandingDuties` from `advanceDelegationNight` (`engine/delegation.ts:420-424`), which the Night labour system runs. |
| Effective | Partial | Attendance is seeded (`rollTaskAttendance`), no-shows skip the care ledger and dock morale/reliability/pay (`workforce.ts:708-787`), but the interval is consumed even on a miss, so there is no retry (CW-04). |
| Observable | Verified | `gaps` lists overdue duty ids; `DUTY_UNAVAILABLE`, `DUTY_NO_SHOW`, `DUTY_LATE` notices. |
| Settled | Verified | Completion ids use `nextDutyCompletionId` + interval guard; completions capped at 64 (`:266-276,517-528`). |
| Repeatable | Verified | Rotation is by that duty's own completion history (`:662-669`). |

## Trace

- Public tool/action: `manage_workforce action=roster|spray_duty|run_round|gaps`.
- Registration/availability: labor domain, `M/A/E`.
- Handler: workforce roster branches.
- Engine mutation: `standingDuties.duties/completions`, morale, reliability, withheld pay.
- Scheduler/Night caller: `advanceDelegationNight` → `advanceStandingDuties`.
- Persisted state/invariants: `StandingDutiesState`, `SprayStandingDutiesState`.
- Observation/alert: overdue and attendance notices.
- Ledger/NAV: care expense on manual rounds; unpaid wages on no-show.
- Source symbol: `src/farmbench/engine/workforce.ts#advanceStandingDuties`.
- Evidence class: source-verified.

## Verdict

Partially functional. Materialization, seeded attendance and duplicate-completion guards work (the prompt's CW-03 note holds); a missed duty is not retried.
