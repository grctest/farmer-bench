# Gate 4 — Propagating (corn)

Run identity: seed `1`, ruleset `standard`, canonical opening, observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, 365-day horizon (730 for next-season). No runtime probe was authorized.

**Gate verdict: PARTIAL (source-verified).** Corn failure propagates to neighbouring
fields, rotation crops, shared bins, shared machines/crew and buyer standing through real
callers. One documented propagation endpoint is missing: storage-pest contamination never
reaches the sale/donation gate, so a contaminated lot can leave the farm through a weaker
outlet (finding F1).

## Trace tuple

| Element | Corn evidence |
|---|---|
| Public tool/action and schema | `plant_field` (next crop on the same or another field), `spray_field` (shared sprayer), `haul_load`/`schedule_delivery`/`sell_spot` (buyer standing), `manage_storage` (shared bin), plus omissions that leave pressure behind. |
| Registration and availability predicate | Field work `M/A/E`; haul/sale `M/A/E`; no special domain for corn. |
| Handler | `createPlantingWorkOrder`; spray/fertilizer creators; `src/farmbench/tools/registry/logistics.ts` haul/elevator handlers; storage actions. |
| Engine mutation | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` (line 1722) inside `#refinedRotationQualityFactor` (line 675); `src/farmbench/engine/yield.ts#consecutiveCornSeasons` and `#continuousCornYieldFactor`; `src/farmbench/engine/application-constraints.ts#crossFieldResistanceUplift`; `src/farmbench/engine/drying.ts#applyCoStoredRiskIndexesNight` and `#coStoredMycotoxinRisk`; `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses`. |
| Scheduler/Night caller | `createAgronomySystem` (rotation quality each tick), `createMarketSystem` (delivery misses, co-storage stamps), `createSchedulerSystem` (shared crew/machine capacity). |
| Persisted state | `fieldHistory` (4 seasons), field `weedSeedbank`, work-order `sprayResistance`, lot `coStoredMateRiskIndexes`, buyer/neighbour standing, structure `pestPopulation`. |
| Observation/alert | Rotation hints in field status, weed/resistance/carryover alerts, standing-shatter and infection alerts, delivery-window notices, pest-contamination notice. |
| Recovery action | Rotate to soybean/alfalfa, spray with a different mode, clean the sprayer, isolate or dry the wet lot, bait pests, appeal a contract default. |
| Buyer/disposal gate | `effectiveGradeForLot`; `buyerStandingBlock`; `lienSaleGuard`. |
| Ledger/NAV settlement | Next-crop yield potential and quality; sale price through buyer standing; co-storage loss postings. |
| Exact source symbol | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`; `src/farmbench/engine/yield.ts#continuousCornFactorForHistory`; `src/farmbench/engine/application-constraints.ts#crossFieldResistanceUplift`; `src/farmbench/engine/drying.ts#effectiveGradeForLot`. |
| Evidence class | source-verified. |

## Propagation paths

| Path | Mechanism | Status |
|---|---|---|
| Same field, next corn season | `consecutiveCornSeasons` counts prior corn/corn_early, `continuousCornYieldFactor` −5/−10/−15% | Wired |
| Same field, any next crop | `rotationPathogenPressure` 8% quality debit; `weedSeedbank` soil-memory factor; `herbicideCarryover` 15% planting fitness debit | Wired |
| Neighbouring field via shared sprayer | `crossFieldResistanceUplift` on the next field's spray resistance | Wired |
| Neighbouring field via shared bin | co-stored mate risk indexes uplift mycotoxin grade of mates; wet lot removal clears both | Wired |
| Shared equipment/crew | Work orders queue on `capacityResourcesForState`; one field's harvest/spray consumes the phase's crew/machine/truck slots | Wired |
| Buyer/counterparty | Delivery-window misses dock standing (`DELIVERY_MISS_PENALTY_CENTS_PER_BU`, 8¢/bu) and reputation terms price later tickets | Wired |
| Buyer via contaminated lot | `storagePestBuyerGate` is called only by `crop-haul.ts#applyHaulWorkOrder` (line 538); `sell_spot`, direct, elevator and donation never read `pestContaminated` | **Broken (F1)** |

The last row is why the gate is partial: contamination is persisted and observable, but it
can be routed around the one gate that enforces it.
