# Stage 12 — Profit, invariants and repeatability — Irrigation pivot

**Stage verdict: Technical pass (source-verified) with one Medium gap; economic viability not established.** No fixed-seed 365-day run.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Ledger/NAV/invariants survive tick/year, including field water effect | `tick.ts`, `ledger.ts`, `scoring.ts#scoreFarmRun`, `state/invariants.ts` | source-verified |
| No used/lease path softens the 28-day lead | `machinery.ts:833-839,1655-1659`; `catalog/data/equipment.json` | source-verified |
| Winterisation state persists second season | field `winterisedYearIndex`; `machine.laidUpForYear` | source-verified |
| `winter-fee` mismatch | `registry-work-orders.ts:1859-2009` | source-verified |

## Complete trace
- **Public tool/action:** full season loop via dispatcher (not runtime-probed).
- **Registration/availability:** stages 01–11 source-verified.
- **Handler:** arithmetic closes 12M purchase→pump fuel→service→repair→winterise→sale weighed against yield recovered.
- **Engine mutation:** balanced postings, one settlement per asset.
- **Scheduler/Night:** 4-phase/365-day clock.
- **Persisted state/invariants:** invariants hold across tick/year.
- **Observation/alert:** notices disclose deadlines/costs.
- **Ledger/NAV:** `scoreFarmRun` includes asset and field effect.
- **Evidence class:** source-verified; **runtime-probed: none.** Technical and economics reported separately.
