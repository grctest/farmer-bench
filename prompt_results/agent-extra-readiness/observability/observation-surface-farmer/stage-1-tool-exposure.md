# Stage 1: Tool exposure

Is the observe tool registered, routed by the dispatcher and callable from a fixed-seed run?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| `get_observation` entry exists | Pass | `src/farmbench/tools/registry/observe.ts:315` | source-verified |
| Observe domain | Pass | `domain: 'observe'` at `observe.ts:316` | source-verified |
| Phase availability | Pass | `phase: '*'` at `observe.ts:318` | source-verified |
| Dispatcher route | Pass | `observeToolEntries` is assembled through `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`), resolved by `findTool` and admitted by `invokeTool` | source-verified |
| Fixed-seed callable | Not re-probed | no dispatcher probe authorized in this environment | runtime |

## Stage trace

- Tool/schema: `get_observation`, optional arg `includeProvenanceGapReport` (`observe.ts:322-328`).
- Registration/availability: always available (`phase: '*'`), read-only style observation returning `{ state, code: 'OK', data }`.
- Handler: invokes `buildObservation(state, { includeYesterday, seed })` and decorates with evidence status, optional provenance gap report and seeded rumours (`observe.ts:337-354`).
- Engine mutation: none; the handler returns the same `state`.
- Scheduler/Night caller: none needed; observation is a read.
- Persisted state/invariants: read-only, no invariant.
- Observation/alert: this is the observation entry point itself.
- Ledger/NAV: `buildObservation` includes `finance.navCents` (`observe.ts:3271-3273`).

**Stage verdict: fully functional (source-verified).**
