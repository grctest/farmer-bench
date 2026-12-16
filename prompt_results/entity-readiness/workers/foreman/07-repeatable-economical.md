# Stage 7 - Repeatable and economical

**Gate:** a second cycle works, guard paths fail safely, a fixed-seed 365-day run can reach terminal state. Technical and economic results reported separately.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Guard paths fail safely | `FOREMAN_NOT_AUTHORISED`, blocked spray/harvest, full span all return unchanged state | source-verified |
| Second season durability | state is persisted in `FarmState`; no deletion path found for seams | source-verified |
| 365-day run | not executed in this audit | not verified |
| Economic effect of delegated review | not established; no run | not verified |

## Trace

- Public tool/action: full season.
- Registry entry: n/a.
- Schema: n/a.
- Availability predicate: n/a.
- Handler: n/a.
- Engine mutation: n/a.
- Scheduler/Night caller: `runTick`.
- Persisted state/invariants: `assertStateInvariants`.
- Observation/alert: n/a.
- Ledger/NAV settlement: `scoreFarmRun`.
- Exact source symbols: `runTick`, `scoreFarmRun`.
- Evidence class: not verified at runtime.

## Assessment

Not verifiable source-only. Required next probe: fixed-seed 365-day run with a foreman and one direct report, exercising policy grant, blocked spray, failed review and quit.
