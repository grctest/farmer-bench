# Gate 08 — Valued and refused correctly

Every grain outlet, dryer handoff, and bin/silo sale or collateral path consumes the same grade, moisture, contamination, and condition truth.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Spot, elevator, direct, and auction tools share lot/asset truth | `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` |
| Registration/availability predicate | Bushel-only lots enforced; elevator intake capped and booked same-day | `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` |
| Handler | Sale handlers ignore caller price/basis in favour of realized market price | `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` |
| Engine mutation | Single grade gate forces `sample` at suspicion threshold on every outlet | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Scheduler/Night caller | Limit-order fills use the same grade/mycotoxin truth as spot | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Persisted state | Lot grade, moisture, DON risk, and bin temperature derive the gate | `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`, `src/farmbench/engine/food-safety.ts#lotBinTemperatureC` |
| Observation/alert | Elevator matrix ranks buyers; disposition explains moisture outcome | `src/farmbench/engine/elevator.ts#elevatorMoistureDisposition` |
| Recovery action | Drying/aeration regrades only via persisted moisture change | `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying` |
| Buyer/disposal gate | Saleable assertion blocks unsafe lots; settled price uses settled grade | `src/farmbench/engine/elevator.ts#assertLotSaleable`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Bin/silo resale and auction haircut by condition without NAV compounding | `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` |

Verdict: Fully functional

Evidence class: source-verified
