# Stage 5 — Invocation

Does a listed info tool reach `invokeTool` and return a real `ok` envelope?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| Admission requires membership in `availableToolsForSession` | `src/farmbench/runner/dispatcher.ts:1208-1237` | source-verified |
| `availableToolsForSession` uses `availableToolsForState` | `src/farmbench/runner/dispatcher.ts:512-529` | source-verified |
| `get_info_network` returns `OK` with a snapshot | `src/farmbench/tools/registry/observe.ts:1530-1534` | source-verified |
| `scout_field_visit` returns `OK` after paying and appending history | `src/farmbench/tools/registry/info-economy.ts:723-749` | source-verified |
| `scout_field_visit` failure envelopes are real codes | `UNKNOWN_FIELD` `:604-606`, `VALIDATION_ERROR` `:615-623`, `INSUFFICIENT_FUNDS` `:628-637` | source-verified |
| Envelope success field | `ToolEnvelope` discriminated on `ok` (`lat.md/public-api.md:21-25`) | committed-artifact |

## Trace

- Tool/schema: `get_info_network`, `scout_field_visit`.
- Registration/availability: admitted in every phase (`'*'`) with the state checks above.
- Handler: `informationNetworkSnapshot`; scouting handler.
- Engine mutation: none vs. paid mutation.
- Scheduler/Night caller: scouting appends history consumed later; no Night caller.
- Persisted state/invariants: scouting history, field observation state, cash, owner hours.
- Observation/alert: snapshot and scouting record.
- Ledger/NAV: scouting debit.
- Source symbol: `src/farmbench/runner/dispatcher.ts#invokeTool`.
- Evidence class: source-verified.

## Result

Pass. A listed info tool is admissible and returns a real result envelope. Runtime invocation was not re-probed.
