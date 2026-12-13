# Stage 3 - Seasonal capacity windows

**Claim under test:** peak week 16 with a 3-week Gaussian spread and a 40-crew-day pool make the best/worst spray weeks visible and consequential.

## Verdict: Partially functional

The curve and the 0% cliff are real, but immediate hires do not draw the pool (`SP-02`).

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Pool 40 x 0.85-1.15 | `src/farmbench/engine/contractor-capacity.ts:121-142` | source-verified | Pass - 34..46 crew-days |
| Gaussian share around week 16 | `src/farmbench/engine/contractor-capacity.ts:150-175` | source-verified | Pass |
| Exhaustion is specific | `src/farmbench/engine/contractor-capacity.ts:396-431`; `hire-contractor.ts:550-571,713-734` | source-verified | Pass |
| Booked share visible in advance | `src/farmbench/tools/registry/machinery.ts:459-509,1963-1986` | source-verified | Pass |
| Immediate hires draw pool | `src/farmbench/tools/registry/machinery/hire-contractor.ts:701-712,1088-1153` | source-verified | Fail (`SP-02`) |
| Pest window vs capacity reconciled | no pest-window gate on the hire; `spray_field` owns threshold/resistance refusals (`src/farmbench/tools/registry-work-orders.ts` and `field-work-resistance.ts`) | source-verified | Pass - the hire does not pretend to time the pest |

## Trace

- **Public tool/action.** `hire_contractor`, `get_contractor_market`, `get_machinery_status`, `spray_field`.
- **Registration and availability.** As stage 1.
- **Handler.** `contractorWeekQuote` / `bookContractor`.
- **Engine mutation.** No capacity state for immediate hires; booked items persist crew-days.
- **Scheduler/Night caller.** Booked settlement.
- **Persisted state and invariants.** As stage 4.
- **Observation and alerts.** Eight-week weeks for spraying in observation (`src/farmbench/engine/observe-views.ts:4823-4846`) with `SP-08` year caveat.
- **Ledger/NAV.** Stage 5.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `SP-02` (High): no persisted drawdown for immediate hires.
- `SP-04` (Medium): published hints can exceed bookable capacity at trusted standing.
