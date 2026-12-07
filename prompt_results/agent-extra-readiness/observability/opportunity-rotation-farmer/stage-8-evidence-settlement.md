# Stage 8: Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that opportunities rotate, or is the mechanic cosmetic?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| opportunities are settlement-inert observation | Pass | projection only `observe.ts:3213-3227` |
| rotation is state-driven, not random | Pass | `opportunityRelevance` reads state presence |
| 365-day pivot-season evidence | Not verified | no run executed | runtime |

## Stage trace

- Tool/schema: `opportunities`.
- Handler: pure projection.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Observation/alert: changes whenever the underlying domain state changes.
- Ledger/NAV: n/a.

**Stage verdict: not verifiable for the 365-day claim; the rotation mechanism is source-verified.** Runtime was not re-probed.

