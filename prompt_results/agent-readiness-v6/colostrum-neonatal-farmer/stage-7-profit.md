# Stage 7 — Profit

## Stage verdict: Not verifiable

Neonatal care changes survival and treatment cash, but no weaned-head pricing, neonatal counterfactual or persona profitability floor exists; source-only audit cannot claim the strategy pays.

## Scope

Compare timely, missed, poisoned and unassisted births through surviving productive head, treatment cost, withdrawals, cash and NAV.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | colostrum/mineral/assist-birth tools, sale and processing tools | source-verified |
| Provider schema/fallback/aliases | product/head/lot aliases normalized | source-verified |
| Dispatcher validation | `livestockSaleGate` and withdrawal checks | source-verified |
| Handler | treatment and vet fees post ledger with ledger-derived cash | source-verified |
| Engine mutation | neonatal mortality term changes surviving head; poisoning posts vet cost and deaths | source-verified |
| Scheduler/Night caller | Night herd tick applies births, deaths, gestation and disease | source-verified |
| Persisted state/invariants | cash/ledger agreement, bounded treatment records | source-verified |
| Observation | colostrum/withdrawal alerts | source-verified |
| Ledger/NAV/scoring | `scoreFarmRun`, `livestockNavValueCents`; committed reference seeds 1/2/3 = −2,095,172 / −3,531,137 / +1,315,119¢ | committed-artifact |

## Positive path

Timely colostrum and clean minerals keep more productive head, avoid vet fees and withdrawals, and raise terminal herd NAV.

## Negative/guard path

Missed windows, copper poisoning and unassisted dystocia cost head and cash; no measured delta is claimed.

## Findings

- **CN-G (Low):** no neonatal counterfactual/profitability floor. Fix: add a paired timely-vs-missed colostrum lens through `src/farmbench/runner/scenario-library.ts#runLensCounterfactual` and a reviewed floor; do not invent constants.
- **CN-D/CN-E (Medium):** uncharged colostrum and absent weaned-head pricing distort the cost/revenue sides of this persona.

Source label: source-verified for mechanics; committed-artifact for baseline. No runtime probe was run.
