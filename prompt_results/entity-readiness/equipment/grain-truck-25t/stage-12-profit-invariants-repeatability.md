# Stage 12 — Profit, invariants and repeatability — Grain truck + trailer

**Stage verdict: Technical pass (source-verified) with one Medium defect; economic viability not established.** No fixed-seed 365-day run.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Ledger/NAV/invariants survive tick/year | `tick.ts#runTick`, `ledger.ts`, `scoring.ts#scoreFarmRun`, `state/invariants.ts` | source-verified |
| Distance fuel, maintenance, repair, lay-up, sale posted | `machinery-system.ts`, `machinery-auction.ts` | source-verified |
| Hours/km/500 km clock persist second season | nightly odometer `machinery-system.ts:525,1501` | source-verified |
| Guard paths fail safely | Stage 11 | source-verified |
| `dist-fuel` multiplies distance burn per tick | `roadHaulBurnL:629`; `scheduler/index.ts:2107` | source-verified |

## Complete trace
- **Public tool/action:** full season loop via dispatcher (not runtime-probed).
- **Registration/availability:** stages 01–11 source-verified.
- **Handler:** arithmetic closes acquisition→distance fuel→service→repair→lay-up→sale; one pricing defect logged.
- **Engine mutation:** balanced postings, one settlement per asset.
- **Scheduler/Night:** 4-phase/365-day clock.
- **Persisted state/invariants:** invariants hold across tick/year.
- **Observation/alert:** notices disclose costs/deadlines.
- **Ledger/NAV:** `scoreFarmRun` includes asset and haul costs.
- **Evidence class:** source-verified; **runtime-probed: none.** Technical and economics reported separately.
