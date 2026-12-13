# Stage 3 - Seasonal capacity windows

**Claim under test:** peak week 5 with a 3-week Gaussian spread and 30 base crew-days x 0.85-1.15 make spring contested; booked share is visible; peak exhaustion returns `CONTRACTOR_UNAVAILABLE`; a trafficable slot is findable; price cannot buy capacity.

## Verdict: Partially functional (`TL-01`)

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Pool 30 x 0.85-1.15 | `src/farmbench/engine/contractor-capacity.ts:121-142` | source-verified | Pass - 26..35 crew-days |
| Gaussian share around 5 | `contractor-capacity.ts:150-175` | source-verified | Pass |
| Exhaustion specific | `contractor-capacity.ts:396-431`; `hire-contractor.ts:550-571,713-734` | source-verified | Pass |
| Booked share visible | `src/farmbench/tools/registry/machinery.ts:459-509,1963-1986` | source-verified | Pass |
| Trafficable slot findable | `hire-contractor.ts:310-324`; `src/farmbench/engine/soil.ts:464-474` | source-verified | Pass - frozen (<2C) and saturated refused |
| Immediate drawdown | `hire-contractor.ts:701-712,1088-1153` | source-verified | Fail (`TL-01`) |
| Price cannot buy capacity | `contractor-capacity.ts:354-431` | source-verified | Pass |

## Trace

- **Public tool/action.** `hire_contractor`, `get_contractor_market`, `get_machinery_status`.
- **Registration and availability.** Stage 1.
- **Handler.** Quote/booking and trafficability gate.
- **Engine mutation.** Booked items persist crew-days; immediate none.
- **Scheduler/Night caller.** Settlement.
- **Persisted state and invariants.** Stage 4.
- **Observation and alerts.** Till is one of the five services quoted in observation; booking row year caveat `TL-07`.
- **Ledger/NAV.** Stage 5.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `TL-01` (High), `TL-03` (Medium).
