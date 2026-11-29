# Stage 12 — Profit, invariants and repeatability — TMR mixer wagon

**Stage verdict: Technical pass (source-verified) with one Medium defect; economic viability not established.** No fixed-seed 365-day run.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Ledger/NAV/invariants survive tick/year with fuel/ration work | `tick.ts`, `ledger.ts`, `scoring.ts#scoreFarmRun`, `state/invariants.ts` | source-verified |
| Wear/condition/service history/feed state persist second year | `MachineState` stamps; `calibration.ts:302` | source-verified |
| Guards fail safely | Stage 11 | source-verified |
| `tmr-tank` phantom tank | `inputs.ts:109,965,1051-1055` | source-verified |

## Complete trace
- **Public tool/action:** full season loop via dispatcher (not runtime-probed).
- **Registration/availability:** stages 01–11 source-verified.
- **Handler:** arithmetic closes acquisition→diesel→service→repair→lay-up→sale against lost milk; one tank defect logged.
- **Engine mutation:** balanced postings, one settlement per asset.
- **Scheduler/Night:** 4-phase/365-day clock.
- **Persisted state/invariants:** invariants hold across tick/year.
- **Observation/alert:** notices disclose costs/deadlines.
- **Ledger/NAV:** `scoreFarmRun` includes wagon and milk receipts.
- **Evidence class:** source-verified; **runtime-probed: none.** One seed/reference dairy margin would not prove profitability.
