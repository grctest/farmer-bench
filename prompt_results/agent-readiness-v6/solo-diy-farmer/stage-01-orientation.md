# Stage 1: Orientation

Whether the solo owner sees hours, fatigue, queue state, resume conditions and next enabling tools without a crew view.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `get_observation`, `get_action_capacity`, `get_owner_status`, `get_work_orders`, `get_profit_levers`. |
| Reachable | Verified | Read-only. |
| Executed | Verified (symbol) | `engine/wellbeing-system.ts#ownerStatusPayload` publishes workload fields; `engine/scheduler/capacity.ts#ownerHoursForState` (`:522-540`). |
| Effective | Partial | Budget `10` (`SUSTAINABLE_DAILY_HOURS`), cap from `OWNER_OPERATOR_BANDS.maxHoursPerDay`, overtime beyond the cap. |
| Observable | Verified | Fatigue, sleep debt, slip risk exposed; `crewHint` is advice, not a prerequisite. |
| Settled | N/A | Read-only. |
| Repeatable | Verified | Pure reads. |

## Trace

- Public tool/action: status/observation reads.
- Registration/availability: clock/labour/field-work groups.
- Handler: owner status payload and capacity snapshot.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: `OwnerWellbeingState`.
- Observation/alert: fatigue, sleep debt, slip risk, queue state.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/engine/wellbeing-system.ts#ownerStatusPayload`.
- Evidence class: source-verified.

## Verdict

Partially functional. The solo owner has a real workload readout; no runtime session was re-probed.
