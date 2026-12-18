# Gate 4 — Propagating

**Verdict: Partially functional.** Failure reaches the hive, the `sclerotinia` rotation group,
adjacent fields/zones, the cooler, the cutting crew, florist headroom and other lots through real
callers. The cooler/capacity and harvest-grade propagations are the weak seams (F1, F2, F3, F6).

Evidence class **source-verified** unless noted.

| Coupling | Real caller chain | Persisted propagation | Exact symbol | Evidence |
|---|---|---|---|---|
| Hired hive → bloom grade | `manage_bees place`/`manageApiaryContracts` → `rentedHivesForField`/`effectiveHives` → Night `canonicalPollinationFactor` → `pollinationFactor` → daily quality → `stand.cumulativeQuality` → `evaluateFlowerQuality` → `flowerHarvestGrade` | pollination coverage 0 → factor 0.925 vs 1.075 at full (sens 0.5); lower cumulativeQuality → one grade rung lower possible | `bees.ts#pollinationFactor:688-713`, `agronomy.ts:1393-1412,2054`, `agronomy-field-weather.ts#canonicalPollinationFactor` | source-verified |
| Predecessor `sunflower`/`dry_bean` → flower | prior `fieldHistory` → `rotationPathogenPressure(history,'sunflower_flowers')` via shared host group `sclerotinia` → planting fitness factor ≤1−0.08; also `refinedRotationQualityFactor` | successor stand `initialQuality` lower; **no harvest-stage `sclerotiniaTimingGrade` for flowers (F6)** | `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS:1664-1669`, `#rotationPathogenPressure:1722-1740`, `#refinedRotationQualityFactor:675` | source-verified |
| Zoned field → adjacent zone | `create_harvest_work_order` on zoned field → `createZonedHarvestWorkOrder` → `applyZoneDECommit` per zone; each zone keeps its own `flowerCutting`/`-cutN` lot | one lot and one labour posting per zone; no cross-zone cooler capacity gate | `crop-zones.ts#isZoneHarvestReady`, `crop-zone-commit.ts:1006-1266`, `labor.ts#postFlowerCutLabour` | source-verified |
| Shared cooler → other lots | `holdFlowers` on lot B after lot A → `flowerCoolerLoadBunches` counts all held bunches against 2,400 cap → `COOLER_FULL` refusal on B | B unheld; A unaffected; `flowerCoolerAlerts` capacity row | `infrastructure-assets.ts#flowerCoolerLoadBunches:401-415`, `#flowerCoolerCapacityGate:506-548`, `observe-alerts.ts:2687-2703` | source-verified |
| Cut crew/PPE → cut settlement | `postFlowerCutLabour` per field/year/cut key (zone appends `field:zone`) → `EXTENDED_SYSTEMS.flowerCutLabour.postings` → ledger wage liability → `flowerEnterpriseBudget` | refusal leaves stand/lot intact; success posts once per cut, two zones cannot dedupe | `labor.ts#postFlowerCutLabour`, `crop-completion.ts:1497-1541`, `flower-enterprise.ts:817-841` | source-verified |
| Florist headroom → other flower lots | `flowerDemandHeadroom(state,'sunflower_flowers')` sums persisted settlements for the crop/year → `settleFloristDemand` clamps `soldBunches` to headroom; `cut_flowers` has its own cap/headroom | one crop's settlement does not reduce the other's cap; extra bunches left as `cull` remainder | `flower-enterprise.ts#floristDemandCapBunches:430-445`, `#flowerDemandHeadroom:447-468`, `#settleFloristDemand:508-513` | source-verified |
| Stale sale → other lots | `settleFloristDemand` leftover relabelled `grade:'cull'` but `valueCents` unchanged → `scoring.ts#collectRawSums` sums `lot.valueCents` into NAV | NAV overstate persists on the leftover lot (F7) | `flower-enterprise.ts:583-613`, `scoring.ts:771-779,788-796` | source-verified |
| Failed cooler → florist refusal | `flowerLotHoldingFailed` checks stamped `storageStructureId` condition/asset failure → `effectiveSaleGrade='cull'` → `QUALITY_REFUSED`; unheld lots return false (F1/F3) | failed cooler forces cull; unheld does not | `infrastructure-assets.ts#flowerLotHoldingFailed:554-574`, `flower-enterprise.ts:523-537` | source-verified |
| Weather/heat → adjacent fields | per-field `weatherForField` microclimate and `evaluateCropKillGates` → `floweringHotDays`/`frostDamagePct` on one stand → its own grade; adjacent fields get own weather profile but no direct disease spread for flowers | per-field grade divergence; no flower-to-flower pathogen spread at harvest | `agronomy-field-weather.ts#settleFieldWeatherAndSoil`, `crop-kill-gates.ts#evaluateCropKillGates`, `weather.ts#frostHarvestGate` | source-verified |

## Gate tuple

- **Public tool/action + schema:** `manage_bees`, `create_harvest_work_order`, `manage_storage action=hold_flowers`, `settle_florist_demand`, `build_structure`/`repair_structure`.
- **Registration/availability:** apiary/field-work/storage/markets/operations domain predicates; cooler must be serviceable only on whole-field completion and `holdFlowers`.
- **Handler:** engine settlement helpers above.
- **Engine mutation:** pollination quality, rotation factor, per-zone lot/labour, cooler load, demand settlements.
- **Scheduler/Night caller:** Night agronomy, storage decay, cooler operating cost, enterprise notices.
- **Persisted state:** stand quality/hot days, field history, inventory lots, cooler load, settlements.
- **Observation/alert:** `flowerCoolerAlerts`, `flower_unit:` readout, `get_field_status`, `flowerEnterpriseObservation`.
- **Recovery action:** place hive, rotate/protect, repair cooler, build second cooler, hire crew.
- **Buyer/disposal gate:** grade/cap/holding-failure refusal at each outlet.
- **Ledger/NAV settlement:** labour, sale, disposal postings; NAV via `lot.valueCents` and cooler buckets (F8 double count).
- **Exact symbol:** `bees.ts#pollinationFactor`, `crop-quality.ts#rotationPathogenPressure`, `infrastructure-assets.ts#flowerCoolerLoadBunches`, `flower-enterprise.ts#flowerDemandHeadroom`.
- **Evidence:** source-verified.

**Conclusion:** Propagation is real for hive, rotation, zone, labour and demand; the cooler/capacity
and harvest-grade propagation seams are carried as F1, F2, F3 and F6.
