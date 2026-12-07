# Gate 4 — Propagating

**Verdict: Fully functional (source-verified).**

Neglect reaches cohorts, lots, shared equipment, fields, buyers and liabilities through real paths.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `husbandry_task`, `collect_products`, `sell_product` |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeToolCore` |
| Engine mutation | `livestock-tick.ts#advanceHerdForTick` → `settleMortality`; `dairy-operations.ts#mastitisRiskFromMissedMilking` |
| Scheduler / Night caller | `tick.ts#runTick` |
| Persisted state | herd health/head, milk lot `scc`/`netPriceMultiplier`, machine condition |
| Observation / alert | `reserveAlerts`, `nutritionShareAlerts` |
| Recovery action | feed/water/vet/milking/service |
| Buyer / disposal gate | `milkOutletBlock`, `livestockSaleGate` |
| Ledger / NAV settlement | `postLedgerEntry`, `computeNav` |
| Exact source symbol | `src/farmbench/engine/dairy-operations.ts#mastitisRiskFromMissedMilking` |
| Evidence class | source-verified |

## Notes
Missed milkings raise SCC and clinical mastitis (`mastitisRiskFromMissedMilking`, capped at 3 sessions
and 600 SCC uplift, `dairy-operations.ts:899-932`), which then reaches milk grade and settlement
through `deriveMilkComponents` → `milkSettlementMultiplier`. Shared machine wear reaches queued orders
through `capacityResourcesForState`.
