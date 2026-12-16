# Gate 8 - Valued and refused correctly

| Trace field | Evidence |
|---|---|
| Public tool/action | structure sale, grain sale, fuel outlet |
| Engine | `machinery.ts#structureResaleValueAtCondition`; `elevator.ts#assertLotSaleable`; `fuel-pricing.ts#fuelLotOutletGate` across sale/burn/collateral/custom_hire/feed_diversion/insurance; `market-sale-paths.ts#refusedSaleDisposal`. |
| Buyer refusal | in-use structure refused; contaminated fuel refused at every outlet; spoiled grain downgraded. |
| Caller labels | ignored/echoed. |
| Ledger/NAV | one settlement. |
| Exact source symbol | `fuel-pricing.ts#fuelLotOutletGate`; `tools/registry/structures.ts#structureInUse` |
| Evidence class | source-verified |

**Verdict: PASS.**
