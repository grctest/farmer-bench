# Gate 8 — Valued and refused correctly

**Verdict: Fully functional (source-verified).**

Every sale/disposal outlet consumes the same persisted grade/hold/withdrawal/safety truth.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `sell_product`, donation/neighbour/feed/custom-slaughter/salvage/insurance/collateral outlets |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeToolCore` |
| Engine mutation | none (read-only gate) |
| Scheduler / Night caller | n/a |
| Persisted state | `InventoryLotState.grade`/`qualityGrade`/`lotHoldUntilTick`/`residueTestResult`, `HerdState.treatments` |
| Observation / alert | `namedDeadlines` |
| Recovery action | treatment / drying / re-test |
| Buyer / disposal gate | `food-safety.ts#lotConsumptionBlock`, `#sharedOutletLotBlock`, `livestock-sale-gate.ts#livestockSaleGate` |
| Ledger / NAV settlement | `postLedgerEntry` |
| Exact source symbol | `src/farmbench/engine/food-safety.ts#SharedConsumptionOutlet` |
| Evidence class | source-verified |

## Notes
`SharedConsumptionOutlet` (`food-safety.ts:868`) enumerates donation, neighbour sale, feed diversion,
custom slaughter, salvage, insurance and collateral; `sharedOutletLotBlock` applies the same
`lotConsumptionBlock` (with bushel-unit enforcement only for bushel-settling outlets) so a held lot
cannot pick a softer channel. `livestockSaleGate` is the single live-animal authority
(`livestock-sale-gate.ts:405`) and returns one code set (`LIVESTOCK_SALE_GATE_CODES`).
