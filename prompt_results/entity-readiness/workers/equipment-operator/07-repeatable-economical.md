# Stage 7 - Repeatable and economical

**Gate:** second cycle works, guard paths fail safely, fixed-seed 365-day run can reach terminal state; technical and economic results separate.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Guards fail safely | exhausted/cert/under-skill/over-cap refusals return unchanged state (`scheduler/index.ts:275-390`) | source-verified |
| Second season durability | `WorkerState` persists across years in `FarmState` | source-verified |
| 365-day run | not executed | not verified |
| Economics | band ${1800-3200}¢/h, overtime 1.5x, payroll penalty compounding, comp premium - priced; profitability not established | source-verified for prices only |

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

Not verifiable source-only. Proposed probe: fixed seed, hire one operator at band midpoint, run 365 days with spray/haul rotations and one exhaustion event.
