# Gate 4 — Propagating

Verdict: **Partially verified**.

| Spread path | Mechanism | Symbol | Evidence |
|---|---|---|---|
| Root lot → cellar | capacity in cwt, condition factor | `rootOccupancyCwt` (`engine/storage-logistics.ts:253`), `rootStructureConditionFactor` (`:216`) | source-verified |
| Root lot → buyer | grade/holding truth | `assertLotSaleable` (`engine/elevator.ts:456`), `sugarBeetGradeForMeasuredQuality` | source-verified (symbols) |
| Flower lot → cooler | capacity + cooling gate | `flowerCoolerCapacityGate`, `flowerCoolingGate` (`engine/infrastructure-assets.ts`) | source-verified (symbols) |
| Flower lot → florist demand | demand cap | `floristDemandCapBunches` (`engine/flower-enterprise.ts`) | source-verified (symbol) |

Exact demand/refusal propagation and cellar-to-cellar spread were not traced end-to-end (not re-probed).
