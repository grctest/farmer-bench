# Stage 4: Daily life loop

Owner fatigue, sustainable hours, rest days and slip risk as operational constraints.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `get_owner_status`, `get_action_capacity`, `reflect`, sleep via `end_day`. |
| Reachable | Verified | Workload is always present for the owner. |
| Executed | Verified (symbol) | `engine/wellbeing-system.ts#advanceOwnerWellbeing`; `SUSTAINABLE_DAILY_HOURS = 10` (`:12`); overload begins above 10 (`:93`, `:170`). |
| Effective | Partial | `fatigueCapacityMultiplier` floors at 0.5, grounded units excluded before the floor (`capacity.ts:103-119`). |
| Observable | Verified | `capacitySlipRisk` capped 0.25 (`CAPACITY_SLIP_RISK_CAP`), sleep-debt readout capped 100. |
| Settled | N/A | No direct posting; consequences flow through capacity and slip. |
| Repeatable | Verified | Daily reset of worked hours. |

## Trace

- Public tool/action: owner status/capacity reads, `reflect`.
- Registration/availability: labour/clock groups.
- Handler: owner status payload.
- Engine mutation: fatigue, stress, sleep debt, worked hours.
- Scheduler/Night caller: `advanceOwnerWellbeing` on Night.
- Persisted state/invariants: `OwnerWellbeingState`.
- Observation/alert: fatigue/slip/sleep-debt readouts.
- Ledger/NAV: none directly.
- Source symbol: `src/farmbench/engine/wellbeing-system.ts#advanceOwnerWellbeing`.
- Evidence class: source-verified.

## Verdict

Partially functional. The hero-schedule constraint is real and bounded; no multi-day fatigue run was executed.
