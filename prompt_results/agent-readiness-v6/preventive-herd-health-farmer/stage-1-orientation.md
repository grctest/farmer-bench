# Stage 1 - Orientation (herd health status, herd status, observation)

Verdict: **Partially functional** - the fridge read is synthetic when the seam is absent. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_herd_health_status`, `get_herd_status` and `get_observation` are each registered once in the livestock/observe registries. |
| Reachable | pass | Read-only, phase `*`. |
| Executed | pass | Handlers read `herd.healthProgramme`, care ages, disease/quarantine and notices from state. |
| Effective | **partial** | `src/farmbench/engine/herd-work.ts#herdWorkFor` (lines 107-115) returns a fabricated `{fridgeTempC: VACCINE_FRIDGE_TARGET_C, fridgeExcursions: 0}` when the seam is absent, so a status read cannot distinguish "no excursions" from "no records". The Night pass does materialize on outage (`advanceHerdWorkNight` early-returns only when powered and absent), so the loss is observability, not physics. |
| Observable / recoverable | pass | Due tasks, results, fridge excursions and enabling tools are published. |
| Settled / durable | n/a | Read-only. |
| Repeatable / economical | pass | Deterministic reads. |

## Trace

- Tools: `get_herd_health_status`, `get_herd_status`, `get_observation`.
- Registration: livestock registry, `observeToolEntries`.
- Handler: read-only projections.
- Engine reads: `herdWorkFor`, `dueHealthTasks`, `herdHealthAlerts`, `careStatus`.
- Night caller: `advanceHerdWorkNight` via `createLaborSystem` (stage 5).
- Persisted state: `herd.healthProgramme`, `extendedSystems.herdWork`.
- Observation/alert: `herdHealthAlerts` + herd decision projection.
- Ledger/NAV: none.
- Exact symbols: `herdWorkFor`, `dueHealthTasks`, `herdHealthAlerts`, `careStatus`.

## Notes

PHH-8 (Low) in findings-and-fixes.md.
