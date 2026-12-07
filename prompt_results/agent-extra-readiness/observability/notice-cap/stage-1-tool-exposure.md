# Stage 1: Tool exposure

Is the observe tool registered, routed by the dispatcher and callable from a fixed-seed run?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| `get_observation` registered | Pass | `src/farmbench/tools/registry/observe.ts:315` | source-verified |
| phase `*` | Pass | `observe.ts:318` | source-verified |
| dispatcher route | Pass | registry assembly / `findTool` / `invokeTool` (`lat.md/tools.md` Dispatcher sessions) | source-verified |
| fixed-seed probe | Not re-probed | no dispatcher probe authorized | runtime |

## Stage trace

- Tool/schema: `get_observation`.
- Registration/availability: always available.
- Handler: `buildObservation` (`observe.ts:337`).
- Engine mutation: none.
- Observation/alert: the notice slice is produced by `buildObservationTail` (`observe-views.ts:3495-3542`).
- Ledger/NAV: not relevant.

**Stage verdict: fully functional (source-verified).**
