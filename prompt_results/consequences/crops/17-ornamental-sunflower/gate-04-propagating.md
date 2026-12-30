# Gate 4 — Propagating

Gate question: does failure reach the hive, Sclerotinia rotation group, adjacent fields, cooler
capacity, cutting crew, florist headroom and other held lots through real callers?

Run identity: seed `1` (repeats `2`, `3`), `standard`, `full`/`herd`, `baseline`, `pragmatist`,
365 days. Evidence: `source-verified` unless marked. No runtime probe.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | `manage_bees`/apiary hire+contracts; `harvest_field`; `spray_field`; `sell_direct`; `settle_florist_demand`; `build_structure`; `hire_worker` |
| Registration / availability predicate | apiary tools in `src/farmbench/tools/livestock/apiary.ts`; `harvest_field` phase `*`; `sell_direct`/`settle_florist_demand` phase `M/A/E` |
| Handler | `pollinationFactor` (`bees.ts:747`), `rotationPathogenPressure` (`crop-quality.ts:1820`), `flowerCoolerCapacityGate` (`infrastructure-assets.ts:564`), `postFlowerCutLabour` (`labor.ts`), `flowerDemandHeadroom` (`flower-enterprise.ts:455`) |
| Engine mutation | `qualityHistory[].pollinationFactor`, `stand.infectionPressure`, `storageStructureId` load, `flowerCutLabour` postings, `flowerDemand.settlements` |
| Scheduler / Night caller | `agronomy.ts` tick computes `canonicalPollinationFactor`/`pollinationFactor`; `flowerCoolerLoadBunches` counts physical occupancy; `postFlowerCoolerOperatingCost` charged nightly |
| Persisted state | hive population at field; `fieldHistory` predecessor crop; `stand.infectionPressure`; cooler occupancy across lots; `extendedSystems.flowerDemand.settlements` |
| Observation / alert | apiary deficit/quality readouts; `crop:infection` ≥0.5; `crop:flowering_heat`; `flower_capacity:*:COOLER_FULL`; `FLOWER_SETTLEMENT` notice |
| Recovery action | `manage_bees` hive placement/rent; `spray_field` (not wired for flower Sclerotinia, F-04); `build_structure` second cooler; `hire_worker`/`buy_ppe` |
| Buyer / disposal gate | `flower_cull` vs `florist_direct`; shared `flowerDemandHeadroom`; shared `budget` cooler allocation |
| Ledger / NAV settlement | cooler cost shared across crops via `flowerCoolerAllocation`; cut labour per field/cut key; shared sale headroom |
| Exact source symbols | `CROP_POLLINATION` (`pollination-crops.ts:25`, `sunflower_flowers: [0.5, fs25_boosted 0.5]`), `pollinationFactor` (`bees.ts:747`), `ROTATION_PATHOGEN_HOST_GROUPS` (`crop-quality.ts:1743`, `sunflower_flowers: 'sclerotinia'`), `rotationPathogenPressure` (`:1820`), `sclerotiniaDiseasePressure` (`pests.ts:683`), `flowerCoolerCapacityGate` (`infrastructure-assets.ts:564`) |
| Evidence class | `source-verified`; catalog facts `committed-artifact` |

## Propagation paths proved

| Prop variant | Real coupling | Propagation |
|---|---|---|
| Hive failure | `CROP_POLLINATION.sunflower_flowers` sensitivity 0.5 (`fs25_boosted`); `pollinationFactor` range 0.925–1.075 | Missing hive lowers the stand quality integral and yield; adjacent fields sharing the apiary are coupled through effective hive coverage per field |
| Sclerotinia rotation | `ROTATION_PATHOGEN_HOST_GROUPS` maps `sunflower_flowers` to `sclerotinia` with `sunflower`/`dry_bean`/`canola`/`cut_flowers` | `rotationPathogenPressure` scales cumulative quality (`* (1 − 0.08·pressure)`); `fieldDiseasePressureFromState` consumes it; `sclerotiniaDiseasePressure` feeds the alert path |
| Shared cooler | `flowerCoolerStructures` totals `flowerCoolerLoadBunches` across all bunches | A full 2,400-bunch cooler forces a later lot to `COOLER_FULL`; a failed cooler downgrades every lot stamped to it via `flowerLotHoldingFailed` |
| Cut crew | `postFlowerCutLabour` per field/zone key + `withinOperatorDailyShiftCap` (persisted `flowerCutLabour` + worker daily seam) | A cut on one field consumes the operator's daily hours; a second field cut that day is refused `OPERATOR_EXHAUSTED` |
| Florist headroom | `flowerDemandHeadroom` sums settlements per `yearIndex`/crop | One settlement consumes headroom for the crop-year; subsequent `settle_florist_demand` returns `CAPACITY_EXCEEDED` |
| Adjacent fields | shared field weather and apiary hive coverage; `fieldHistory` per field | Weather/hive/wetness propagate across fields; rotation pressure is per-field history |
| Shared cost | `flowerCoolerAllocation` splits the cooler cost pool across crops by bunch activity | Cooler cost appears on both crops' enterprise budgets |

## Gaps

- **F-04**: in-season `sclerotiniaHarvestSettlement` and the head-rot alert exclude `sunflower_flowers`,
  so the Sclerotinia propagation stops at the quality integral and never becomes a graded
  remediation/spray loop.
- **F-05**: missing `ROTATION_INTERVAL_YEARS` row means the host-group pressure decays after one year.
- **F-08**: `florist_direct` does not consume or propagate the seeded demand headroom.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: **Partially functional** — real multi-entity coupling exists for hive, cooler, crew and
  rotation pressure; F-04/F-05 weaken the Sclerotinia leg and F-08 breaks the demand-cap leg.
