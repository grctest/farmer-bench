# Gate 8 — Valued and refused correctly

| Trace element | Value |
|---|---|
| Public tool/action and schema | `sell_spot`, `sell_product`, `deliver_to_coop`, `donate`, `send_to_processing`, `trade_with_neighbour`, `cull_livestock`, `sell_equipment`-style outlets, insurance/collateral tools |
| Registration/availability predicate | Availability + phase; buyer/outlet handlers |
| Handler | Outlet handlers call the shared gates before any state/cash mutation |
| Engine mutation | Refusal returns code + `enablingTool` + ignoredArgs; no cash/head/lot removal on refusal |
| Scheduler/Night caller | Limit-order fills and elevator settlement reuse the same grade/gate |
| Persisted state | `InventoryLotState.grade`, `qualityGrade`, `lotHoldUntilTick`, `residueTestResult`, `quarantined`; `HerdState.treatments`/`quarantineUntilDay` |
| Observation/alert | Alerts explain refusal cause; caller receives `ignoredArgs` |
| Recovery action | Actionable next step in refusal reason |
| Buyer/disposal gate | `food-safety.ts#lotConsumptionBlock`, `#sharedOutletLotBlock`; `livestockSaleGate`; `effectiveGradeForLot`; collateral uses `lotGradeHoldQuarantineBlock` |
| Ledger/NAV settlement | Refusal posts nothing; accepted sale posts once |
| Exact source symbol(s) | `food-safety.ts#lotConsumptionBlock`, `#sharedOutletLotBlock`, `#SharedConsumptionOutlet`; `livestock-sale-gate.ts#livestockSaleGate`; `drying.ts#effectiveGradeForLot` |
| Evidence class | source-verified |

**Gate verdict: Pass with one scope note.** Every audited outlet consumes the
same persisted grade/hold/withdrawal truth: grain and forage outlets (spot,
elevator, direct, specialty, drought outlets) call
`lotConsumptionBlock`/`effectiveGradeForLot`; donation/feed/insurance/salvage/
collateral use `sharedOutletLotBlock`; livestock outlets (sale, auction,
`send_to_processing`) call `livestockSaleGate`. Collateral uses
`lotGradeHoldQuarantineBlock` (one component of `lotConsumptionBlock`) rather
than the full traceability/residue branch; that is intentional for collateral
valuation but is noted as a narrower gate.
