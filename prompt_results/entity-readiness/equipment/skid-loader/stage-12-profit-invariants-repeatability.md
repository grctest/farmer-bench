# Stage 12 — Profit, invariants and repeatability — Skid loader

**Stage verdict: Technical pass (source-verified); economic viability not established.** No fixed-seed 365-day run.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Ledger/NAV/invariants survive tick/year, including touched structures | `tick.ts`, `ledger.ts`, `scoring.ts#scoreFarmRun`, `state/invariants.ts` | source-verified |
| Fuel/service/repair/lay-up/sale posted once | `machinery-system.ts`, `machinery-auction.ts` | source-verified |
| 100-hour service clock persists second season | `machinery-system.ts:525,1501` | source-verified |
| Guard paths fail safely | Stage 11 | source-verified |

## Complete trace
- **Public tool/action:** full season loop via dispatcher (not runtime-probed).
- **Registration/availability:** stages 01–11 source-verified.
- **Handler:** arithmetic closes acquisition→fuel→service→repair→lay-up→sale weighed against structure condition.
- **Engine mutation:** balanced postings, one settlement per asset.
- **Scheduler/Night:** 4-phase/365-day clock.
- **Persisted state/invariants:** invariants hold across tick/year.
- **Observation/alert:** notices disclose costs/deadlines.
- **Ledger/NAV:** `scoreFarmRun` includes loader, structures touched and their NAV.
- **Evidence class:** source-verified; **runtime-probed: none.** Technical and economics reported separately.
