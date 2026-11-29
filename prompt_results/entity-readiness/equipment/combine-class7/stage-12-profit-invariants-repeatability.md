# Stage 12 — Profit, invariants and repeatability — Combine (used class 7)

**Stage verdict: Technical pass (source-verified); economic viability not established.** No fixed-seed 365-day run was authorized.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Ledger, NAV and invariants survive tick/year | `tick.ts#runTick`, `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun`, `state/invariants.ts#assertStateInvariants` | source-verified |
| Losses/fuel/maintenance/repair/lay-up/sale all posted once | `machinery-system.ts`, `machinery-auction.ts` | source-verified |
| Second-season persistence of hours/condition/calibration clock | `MachineState` stamps; `calibrationOverdue` at `calibration.ts:302` | source-verified |
| Guard paths fail safely | Stage 11 trace | source-verified |

## Complete trace
- **Public tool/action:** full season loop via the public dispatcher (not probed at runtime).
- **Registration/availability:** all stages above source-verified.
- **Handler:** source arithmetic closes purchase→fuel→loss→service→repair→lay-up→sale.
- **Engine mutation:** balanced ledger postings; one settlement per asset.
- **Scheduler/Night:** 4-phase/365-day clock at `tick.ts`.
- **Persisted state/invariants:** `assertStateInvariants` holds across tick/year.
- **Observation/alert:** notices disclose losses and deadlines.
- **Ledger/NAV:** `scoreFarmRun` includes the asset and losses.
- **Evidence class:** source-verified; **runtime-probed: none.** Technical support and economics reported separately; one seed/reference margin would not prove profitability.
