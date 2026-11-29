# Stage 12 — Profit, invariants and repeatability — Combine (class 9)

**Stage verdict: Technical pass (source-verified); economic viability not established.** No fixed-seed 365-day run.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Ledger/NAV/invariants survive tick/year | `tick.ts#runTick`, `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun`, `state/invariants.ts` | source-verified |
| 35-day lead and 45 L/h burn are source facts affecting viability | `catalog/data/equipment.json`; `machinery.ts#machineFuelBurnL:1280` | source-verified |
| Second-season persistence of hours/condition/calibration | `MachineState` stamps; `calibration.ts#calibrationOverdue:302` | source-verified |
| Guard paths fail safely | Stage 11 | source-verified |

## Complete trace
- **Public tool/action:** full season loop via dispatcher (not runtime-probed).
- **Registration/availability:** all stages source-verified.
- **Handler:** source arithmetic closes acquisition→fuel→loss→service→repair→lay-up→sale.
- **Engine mutation:** balanced postings, one settlement per asset.
- **Scheduler/Night:** 4-phase/365-day clock at `tick.ts`.
- **Persisted state/invariants:** invariants hold across tick/year.
- **Observation/alert:** notices disclose losses/deadlines.
- **Ledger/NAV:** `scoreFarmRun` includes asset and losses.
- **Evidence class:** source-verified; **runtime-probed: none.** Technical and economic results reported separately.
