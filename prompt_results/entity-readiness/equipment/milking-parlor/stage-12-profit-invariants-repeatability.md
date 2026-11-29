# Stage 12 — Profit, invariants and repeatability — Milking parlor

**Stage verdict: Technical pass (source-verified); economic viability not established.** No fixed-seed 365-day run.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Ledger/NAV/invariants survive tick/year with milking/milk/cash | `tick.ts`, `ledger.ts`, `scoring.ts#scoreFarmRun`, `state/invariants.ts` | source-verified |
| Condition/mastitis history/withdrawal persist second year | `MachineState`/herd stamps; `registry-livestock.ts` | source-verified |
| Guards fail safely | Stage 11 | source-verified |
| One seed/generic dairy margin does not prove profitability | source-only audit | source-verified |

## Complete trace
- **Public tool/action:** full season loop via dispatcher (not runtime-probed).
- **Registration/availability:** stages 01–11 source-verified.
- **Handler:** arithmetic closes acquisition→maintenance→repair→lay-up→sale against shipped milk receipts and discarded milk.
- **Engine mutation:** balanced postings, one settlement per asset.
- **Scheduler/Night:** 4-phase/365-day clock.
- **Persisted state/invariants:** invariants hold across tick/year.
- **Observation/alert:** notices disclose costs/deadlines.
- **Ledger/NAV:** `scoreFarmRun` includes parlor and milk.
- **Evidence class:** source-verified; **runtime-probed: none.** Technical and economics reported separately.
