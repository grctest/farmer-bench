# Stage 12 — Profit, invariants and repeatability — Second grain truck

**Stage verdict: Technical pass (source-verified) with one Medium defect; economic viability not established.** No fixed-seed 365-day run.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Ledger/NAV/invariants survive tick/year for both units | `tick.ts`, `ledger.ts`, `scoring.ts#scoreFarmRun`, `state/invariants.ts` | source-verified |
| Per-unit hours/km/service clock persist second season | `machinery-system.ts:525,1501` | source-verified |
| Shared bottlenecks cap parallel benefit | `storage-logistics.ts`; `drying.ts`; scheduler queue | source-verified |
| `dist-fuel` multiplies distance burn per tick per truck | `machinery-system.ts:629-664`; `scheduler/index.ts:2107` | source-verified |

## Complete trace
- **Public tool/action:** full season loop via dispatcher (not runtime-probed).
- **Registration/availability:** stages 01–11 source-verified.
- **Handler:** arithmetic closes acquisition→distance fuel→service→repair→lay-up→sale for each unit; one pricing defect logged.
- **Engine mutation:** balanced postings, one settlement per asset.
- **Scheduler/Night:** 4-phase/365-day clock.
- **Persisted state/invariants:** invariants hold per unit across tick/year.
- **Observation/alert:** notices disclose costs/deadlines.
- **Ledger/NAV:** `scoreFarmRun` includes both assets and their costs.
- **Evidence class:** source-verified; **runtime-probed: none.** Parallelisation is an economic claim, not proven by one seed or a reference margin.
