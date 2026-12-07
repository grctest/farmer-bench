# Stage 6: Unwired helper

Find live callers of `cellWeatherInputs`: is it consumed by a tick or tool, or only built in docs/tests?

Verdict: **Functional — the prompt's premise is wrong; the helper is live.**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `weather-field.ts:296`. |
| Reachable | Yes | `grid-tick.ts:701`. |
| Executed | Yes | Per dirty cell. |
| Effective | Yes | Converts day precip/temperature and the cell delta into `waterCellTick` and thermal inputs. |
| Observable/recoverable | n/a | Internal. |
| Settled/durable | Yes | Feeds moisture and quality. |
| Repeatable/economical | Yes | Pure. |

## Per-stage trace

- Tool/schema: none.
- Registration/availability: exported helper.
- Handler: `cellWeatherInputs(precip/4, tMin, tMax, delta)` (`grid-tick.ts:701-706`).
- Engine mutation: via `waterCellTick` and thermal quality.
- Scheduler/Night caller: `updateDirtyChunks`.
- Persisted state/invariants: moisture layer.
- Observation/alert: none.
- Ledger/NAV: through quality.
- Source symbol: `spatial/weather-field.ts#cellWeatherInputs`.
- Evidence class: source-verified.

## Correctly unwired helper

`standardCellWeatherFor` (`weather-field.ts:347`) has no engine caller. The authority map records it as an advisory helper exercised only by tests (`validity/authority-map.ts:111-116`). That is a documented test-only helper, not a live tick input; it is recorded as Low in findings for completeness.
