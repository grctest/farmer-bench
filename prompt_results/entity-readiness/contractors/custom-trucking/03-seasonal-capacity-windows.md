# Stage 3 - Seasonal capacity windows

**Claim under test:** peak week 31 with a 3-week Gaussian spread and 50 base crew-days x 0.85-1.15 concentrate post-harvest demand; booked share is visible; peak exhaustion returns `CONTRACTOR_UNAVAILABLE`; the scan finds a workable slot.

**Verdict: Partially functional (`TR-01`).**

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Pool 50 x 0.85-1.15 | `src/farmbench/engine/contractor-capacity.ts:121-142` | source-verified | Pass - 43..58 crew-days |
| Gaussian share around 31 | `contractor-capacity.ts:150-175` | source-verified | Pass |
| Exhaustion specific | `contractor-capacity.ts:396-431`; `hire-contractor.ts:550-571,713-734` | source-verified | Pass |
| Booked share visible | `src/farmbench/tools/registry/machinery.ts:459-509,1963-1986` | source-verified | Pass |
| Workable slot findable | `hire-contractor.ts:163-188`; `contractor-capacity.ts:238-264` | source-verified | Pass with `TR-03` caveat |
| Immediate drawdown | `hire-contractor.ts:701-712,1088-1153` | source-verified | Fail (`TR-01`) |
| Price cannot buy capacity | `contractor-capacity.ts:354-431` | source-verified | Pass |

## Trace

- **Public tool/action.** `hire_contractor`, `get_contractor_market`, `get_machinery_status`.
- **Registration and availability.** Stage 1.
- **Handler.** Quote/booking.
- **Engine mutation.** Booked items persist crew-days; immediate none.
- **Scheduler/Night caller.** Settlement.
- **Persisted state and invariants.** Stage 4.
- **Observation and alerts.** No trucking quote in the compact slice (`TR-07`); market tool covers it.
- **Ledger/NAV.** Stage 5.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `TR-01` (Medium), `TR-03` (Medium).
