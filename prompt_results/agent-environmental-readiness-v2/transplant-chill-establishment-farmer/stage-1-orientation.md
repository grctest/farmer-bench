# Stage 1 — Orientation

Does the batch readout expose readiness, night temperature and the planting
window before hand-off?

## Evidence matrix

| Field | Exposed? | Source | Evidence class |
| --- | --- | --- | --- |
| Readiness / ready day | Yes | `src/farmbench/engine/transplants.ts:367-380`, `:474-527` | source-verified |
| Planting window (ready-through) | Yes | `transplants.ts:374-380`, alerts `:504-510` |
| Health % | Yes (alerts) | `transplants.ts:499-511` |
| Night temperature | No | `transplants.ts:342-351` reads it internally, never exposes it |
| Weather factor | No | `transplants.ts:390-395` |

## Per-stage trace

- **Tool/schema:** batch readout / `transplantAlerts`.
- **Registration/availability:** nursery/greenhouse and transplant tools.
- **Handler:** `transplantAlerts` (`transplants.ts:474`).
- **Engine mutation:** read-only.
- **Scheduler/Night caller:** `advanceTransplantNight` (`:432`).
- **Persisted state/invariants:** `TransplantBatchState` window fields.
- **Observation/alert:** event messages with enabling tool.
- **Ledger/NAV:** none.
- **Source symbol:** `transplantAlerts` (`transplants.ts:474`).
- **Evidence class:** source-verified.

## Assessment

Partially functional: readiness and window are clear, but the agent cannot see
the night temperature or the chill factor it will be charged at hand-off
(FB-TC-02).
