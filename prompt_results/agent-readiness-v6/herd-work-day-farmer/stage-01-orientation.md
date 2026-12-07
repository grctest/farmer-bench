# Stage 1: Orientation

Whether sessions, resistance, fridge temperature/excursions, vaccine efficacy, weights, condition and drench history are readable and name the next action.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `manage_herd_work action=status` (`tools/registry/herd-work.ts:223-238`), `get_herd_status`, `get_welfare_report`, `track_condition`. |
| Reachable | Verified | `status` is a read branch and does not require a stock operator (`MUTATING_HERD_WORK_ACTIONS`, `:79-85`). |
| Executed | Verified (symbol) | `herdWorkFor` and `herdWorkAlerts` (`engine/herd-work.ts:105,600`). |
| Effective | Verified | Reads the same seam the mutating actions write. |
| Observable | Verified | Returns sessions, `drenchResistance`, `lastDrenchProduct`, `fridgeTempC`, `fridgeExcursions`, `vaccineEfficacy`, alert ids. |
| Settled | N/A | Read-only. |
| Repeatable | Verified | Pure reads. |

## Trace

- Public tool/action: `manage_herd_work action=status`, `get_herd_status`, `get_welfare_report`, `track_condition`.
- Registration/availability: livestock domain, phase `M/A/E`.
- Handler: `herdWorkToolEntries` status branch.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: `HerdWorkState`.
- Observation/alert: `herdwork:<session>` and `herdwork:fridge`.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/engine/herd-work.ts#herdWorkFor`.
- Evidence class: source-verified.

## Verdict

Fully functional. The read surface discloses the persisted muster state and the fridge condition.
