# Stage: work windows

## Evidence matrix

| Gate | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `workWindowForDay` | yes | yes | Night cache/enable | yes | cached day | per day | yes |
| `advanceWorkWindowNight` | yes | yes | Night | yes | cached day | per day | yes |
| `assessWorkWindow` | yes | yes | tools/observation | partial | assessment | per read | yes |
| `workWindowGate` | yes | yes | field work | yes | rejection | per action | yes |

## Trace

- Tool/schema: `manage_work_windows` (`src/farmbench/tools/registry/work-windows.ts#workWindowToolEntries`) supports `enable` and `read`.
- Registration/availability: the seam is an optional `extendedSystems.workWindow`; absent means neutral reads (`src/farmbench/engine/work-windows.ts:155`, `195`).
- Handler: `workWindowForDay` draws smoke on `weather.ops` and lightning with `LIGHTNING_BASE_PROBABILITY = 0.06`, doubled in days 120-260 and 0.4x otherwise, adding a 2-hour restart delay (`work-windows.ts:94-121`, constants at `:14-18`). `advanceWorkWindowNight` caches the upcoming day and rolls into the next year (`work-windows.ts:148-186`).
- Engine mutation: `assessWorkWindow` combines smoke (closed at 55, marginal at 35), lightning and trafficability into spray/harvest/outdoor verdicts (`work-windows.ts:189-297`). `workWindowGate` returns the canonical code, enabling tool, cached day and restart delay (`work-windows.ts:304-329`).
- Scheduler/Night caller: Night caches; field-work tools refuse a closed spray/harvest window with `WORK_WINDOW_CLOSED` and a reason (`src/farmbench/tools/registry/field-work.ts:170-202`).
- Persisted state/invariants: the seam is canonical-omitted when absent; no dedicated validator beyond the general state gate.
- Observation/alert: `workWindowAlerts` warns on smoke and lightning (`work-windows.ts:374-409`); `buildObservation` consumes it.
- Ledger/NAV: not applicable.

## Gap

`assessWorkWindow`'s spray verdict reads `resolvedOptions.sprayTrafficable ?? true` (`work-windows.ts:200`) and ignores the positional `trafficable` argument, while harvest and outdoor use `trafficable` directly (`work-windows.ts:253`, `280`). Callers that pass only the positional argument, such as `assessWorkWindow(state, field.trafficable)` in `src/farmbench/engine/observe-views.ts:1800` and `:2323` and `src/farmbench/tools/registry/observability.ts:2779`, therefore read spray as open on non-trafficable ground while harvest/outdoor read closed. `field-work.ts` avoids this by passing `sprayTrafficable` explicitly. `lat.md/weather.md:65` states spray, harvest and outdoor all respect trafficability. Recorded as `EVT-04`.

## Evidence class

Source-verified (file:line). Runtime not re-probed.
