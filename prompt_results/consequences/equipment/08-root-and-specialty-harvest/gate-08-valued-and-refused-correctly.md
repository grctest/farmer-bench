# Gate 8 - Valued and refused correctly

| Trace field | Evidence |
|---|---|
| Public tool/action | spot/direct/specialty/florist/cull/oil outlets, collateral |
| Engine | `market-sale-paths.ts#settledLotPriceCents`, `crop-quality.ts#specialtyCropBand`, `flower-enterprise.ts#settleFloristDemand`/`#floristDemandCapBunches`, `flower-quality.ts#persistedFlowerSaleGrade`, `elevator.ts#assertLotSaleable`, `animal-enterprises.ts#fishGrade` analogue for root lots. |
| Buyer refusal | florist demand cap, cull-only channel, grade cap |
| Caller labels | ignored/echoed |
| Ledger/NAV | one settlement |
| Exact source symbol | `flower-enterprise.ts#settleFloristDemand` |
| Evidence class | source-verified |

**Verdict: PASS.** A bunch cannot enter the oil-crush channel by alias, and a root lot must use weight-unit outlets.
