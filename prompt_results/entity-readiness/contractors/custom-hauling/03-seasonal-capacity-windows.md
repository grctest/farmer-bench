# Stage 3 - Seasonal capacity windows

**Claim under test:** peak week 31 with a 3-week Gaussian spread and a 60-crew-day pool make the booking window visible and consequential.

## Verdict: Partially functional

The seeded curve and the 0% cliff are real. Immediate hires do not draw the pool (`HU-01`), so the agent's own repeated immediate use cannot starve the window.

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Pool 60 x 0.85-1.15 | `src/farmbench/engine/contractor-capacity.ts:121-142` | source-verified | Pass - 51..69 crew-days |
| Gaussian share around 31 | `contractor-capacity.ts:150-175` | source-verified | Pass |
| Exhaustion specific | `contractor-capacity.ts:396-431`; `hire-contractor.ts:550-571,713-734` | source-verified | Pass |
| Booked share visible | `src/farmbench/tools/registry/machinery.ts:459-509,1963-1986` | source-verified | Pass |
| Immediate drawdown | `hire-contractor.ts:701-712,1088-1153` | source-verified | Fail (`HU-01`) |
| Recorded-only economic content | `hire-contractor.ts:60-64`; no field effect | source-verified | Crew-days are the product; scarcity matters |

## Trace

- **Public tool/action.** `hire_contractor`, `get_contractor_market`, `get_machinery_status`.
- **Registration and availability.** Stage 1.
- **Handler.** Quote and booking.
- **Engine mutation.** Booked items persist crew-days; immediate hires persist none for capacity.
- **Scheduler/Night caller.** Settlement.
- **Persisted state and invariants.** Stage 4.
- **Observation and alerts.** No hauling quote in the compact slice (`HU-09`); the market tool covers it.
- **Ledger/NAV.** Stage 5.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `HU-01` (Medium), `HU-03` (Medium).
