# Stage 3 - Seasonal capacity windows

**Claim under test:** peak week 24, 3-week Gaussian spread and 30 base crew-days x 0.85-1.15 concentrate demand; booked share is visible; peak exhaustion returns `CONTRACTOR_UNAVAILABLE`; the scan can find a curing window with capacity; price cannot buy capacity that is gone.

**Verdict: Partially functional (`BA-01`)**

The seeded curve, visibility and cliff are real. Immediate hires do not draw the pool, so the agent's own immediate bale hires cannot exhaust the peak.

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Pool 30 x 0.85-1.15 | `src/farmbench/engine/contractor-capacity.ts:121-142` | source-verified | Pass - 26..35 crew-days |
| Gaussian share around 24 | `contractor-capacity.ts:150-175` | source-verified | Pass |
| Exhaustion specific | `contractor-capacity.ts:396-431`; `hire-contractor.ts:550-571,713-734` | source-verified | Pass |
| Booked share visible | `src/farmbench/tools/registry/machinery.ts:459-509,1963-1986` | source-verified | Pass |
| Curing window findable | `src/farmbench/engine/forage.ts:1208-1220` (`forageCutWindow`) plus the 8-week market | source-verified | Pass - the hire does not gate the window; the farmer must time it |
| Immediate drawdown | `hire-contractor.ts:701-712,1088-1153` | source-verified | Fail (`BA-01`) |
| Price cannot buy capacity | `contractor-capacity.ts:354-431` | source-verified | Pass |

## Trace

- **Public tool/action.** `hire_contractor`, `get_contractor_market`, `get_machinery_status`, `manage_forage`.
- **Registration and availability.** Stage 1.
- **Handler.** Quote/booking; the curing decision lives in forage tools.
- **Engine mutation.** Booked items persist crew-days; immediate none.
- **Scheduler/Night caller.** Settlement.
- **Persisted state and invariants.** Stage 4.
- **Observation and alerts.** Curing alert for baling bookings (`observe-alerts.ts:2711-2725`); no baling quote in the compact slice (`BA-08`).
- **Ledger/NAV.** Stage 5.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `BA-01` (Medium), `BA-02` (Medium).
