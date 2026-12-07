# Stage 8: Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that every actionable slice appears, or is the mechanic cosmetic?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| observation is settlement-inert | Pass | handler returns the same state (`observe.ts:333-355`) | source-verified |
| advisory vs persisted ids disclosed | Pass | `settlementBasis` `observe.ts:3525-3531` | source-verified |
| projection ids cannot collide with persisted ids | Pass | runtime throw `observe.ts:3198-3205` | source-verified |
| 365-day appearance of every slice | Not verified | no run executed | runtime |

## Stage trace

- Tool/schema: `settlementBasis`, `advisoryProjection` (`observe.ts:1992-2012`).
- Handler: asserts forecasts are not settlement inputs (`observe.ts:3125-3129`).
- Engine mutation: none.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: projections are excluded by construction.
- Observation/alert: labels distinguish advisory from persisted values.
- Ledger/NAV: NAV uses terminal basis (`observe.ts:3271-3273`).

**Stage verdict: not verifiable for the 365-day claim; the structural honesty checks are fully functional.** Runtime was not re-probed in this environment.
