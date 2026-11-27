# Stage 6: receivables

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| FSA cash at payment | postFsaArcPlc | Day 215 only | `plcPaymentCents`/`arcPaymentCents` from state | lending-night.ts calls `postFsaArcPlc` | paid marker once per crop/year | withhold notices | balanced cash | programs.ts:1219, lending-night.ts | source-verified |
| Extended-program receivable | apply_grant extended programs | 45-day receivable lag | `fsaReceivableValuation` haircut at :1351 | `grantReceiptsNight` in finance-system.ts | receivable balance | due-day notice | cash on receipt | programs.ts:273,1351, transfers-night.ts:204 | source-verified |
| Sequestration and rollover | get_fsa_payment | `fsaNetPaymentCents` applies 5.7% | Read and settlement share the calibrated helper | Night | n/a | net readout | net cash | calibrated-finance.ts:318 | source-verified |
| NAV treatment | get_nav_breakdown | `scoreFarmRun` reads receivables | Haircut receivable enters NAV | n/a | no double count | n/a | dual basis | scoring.ts:968 | source-verified |

## Complete source trace

Immediate ARC/PLC payment settles to cash once per crop/year on day 215; extended programmes carry a receivable whose haircut is applied through `fsaReceivableValuation` at settlement, not merely quoted. `grantReceiptsNight` and `settlementSweepsNight` are both wired into `createFinanceSystem`. Land-enterprise receivables were deliberately removed from NAV to avoid double counting (`lat.md/scoring.md:13`).

## Stage findings

- A-04: haircut provenance is not surfaced on the payment tool.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
