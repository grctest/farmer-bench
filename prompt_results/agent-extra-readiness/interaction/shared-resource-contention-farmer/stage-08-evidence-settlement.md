# Stage 8 — Evidence and settlement

Does the fixed-seed probe show bookings bounded by the pool and penalties consistent at settlement, or is exclusivity cosmetic?

## Verdict: Not verifiable in this environment (runtime not re-probed); source shows real bounding for same-year bookings.

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | season loop |
| Registration/availability | 365-day horizon |
| Handler | `hire_contractor`, settlement |
| Engine mutation | `state.scheduled`, ledger |
| Scheduler/Night caller | contractor settlement pass (`lat.md/finance-night.md:55`) |
| Persisted state/invariants | scheduled items removed at settlement |
| Observation/alert | market view + notices |
| Ledger/NAV | contractor_expense / cash |
| Source symbol | `src/farmbench/engine/coop-system.ts:578` |
| Evidence class | source-verified; runtime not re-probed |

## Trace and limits

Source shows the pool bound and the uniform forfeiture are real, not cosmetic (stages 4-7). The cross-year drawdown mismatch (stage 6) means a seeded 365-day run spanning a year boundary could oversubscribe the next-year pool; without an authorized dispatcher probe I cannot demonstrate the magnitude. Evidence label: **source-verified**; runtime **not re-probed**.
