# Gate 3 - Progressive and bounded

**Verdict: Partially functional.** The implemented loss, wear, fuel, downtime,
spoilage and debt paths worsen under explicit clamps and integer settlement, but
some required progressions never start on the default path (zoned mismatch/rock,
trap, spill, tank), so "progressive" is unproven for those cases.

## Gate record

| Field | Entry |
|---|---|
| Public tool/action and schema | Harvest, configure, calibrate, repair, shop, maintenance, lay-up, refuel, unload, storage/drying tools (gate 1). |
| Registration/availability predicate | As gate 1. |
| Handler | As gate 1. |
| Engine mutation | Wear writes `applyMachineWear`; breakdown `breakdownHazard`/`headerBreakageHazard`; loss `combineLossFromSettings`, `applyCombineLoss`; storage `advanceWetHoldingClocks`, `advanceStoragePestsNight`, `applyCoStoredRiskIndexesNight`; debt `upkeepTimeWeightedDebtPoints`/`assetDebtHaircutPct`. |
| Scheduler/Night caller | Night machinery pass; `finance-system.ts#createFinanceSystem` upkeep/structure passes; `market-system.ts#createMarketSystem` co-storage stamp. |
| Persisted state | Condition, hours, settings, wet-holding hours, storage quality, pest population, DON, upkeep debt, notices. |
| Observation/alert | `COMBINE_SETTINGS_LOSS`, `SERVICE_DUE`, `MACHINE_GROUNDED`, cold/gelling/reserve notices, storage heating alerts. |
| Recovery action | Repair, calibrate, dry, isolate, bait pests, lay up. |
| Buyer/disposal result | Grade floor at `effectiveGradeForLot`; distressed machine quote. |
| Ledger/NAV settlement | Integer cents; once keys; NAV reads condition-scaled resale. |
| Exact source symbol | `machinery.ts#applyMachineWear`, `#breakdownHazard`, `#machineBreakdownProbability`, `#headerBreakageHazard`; `harvest.ts#combineLossFromSettings`; `drying.ts#mycotoxinRiskIndex`; `storage-logistics.ts#storagePestNightGrowth`. |
| Evidence class | source-verified; documented bounds also committed-artifact in `lat.md/`. No runtime probe. |

## Bounds verified in source

| Quantity | Bound | Symbol |
|---|---|---|
| Condition wear per worked pass | `min(5, hours x wearFactor x weather x (1+overload))` | `machinery.ts#applyMachineWear` |
| Breakdown hazard (standalone) | `min(0.25, 0.01 + 0.15 x conditionFactor x hoursFactor)` | `machinery.ts#breakdownHazard` |
| Breakdown total | capped at 0.6 after neglect/cold uplift | `machinery.ts#machineBreakdownProbability` |
| Header breakage | `min(0.25, 0.015 + 0.18 x conditionFactor x hoursFactor)` | `machinery.ts#headerBreakageHazard` |
| Rotor loss at harvest | `min(25, settings + base)` percent | `crop-completion-harvest.ts#applyHarvestCompletion` |
| Cracked grain | capped 0.5; grade downgraded to `sample` above 0.08 | `harvest.ts#combineLossFromSettings` |
| Moisture-coupled loss | capped 100 | `harvest-moisture.ts#moistureCoupledHarvestLossPct` |
| Mycotoxin index | 0..100 | `drying.ts#mycotoxinRiskIndex` |
| Cold-exposure nights | 6 per machine-year, decaying per night | `machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` |
| Night fire | 2%/machine-year converted per Night | `machinery-system.ts#MACHINE_NIGHT_FIRE_ANNUAL_PROBABILITY` |
| Fire loss | severity band 15/25/35 condition points; 5 days downtime | `machinery.ts#MACHINE_FIRE_LOSS_BY_SEVERITY`, `#MACHINE_FIRE_DOWNTIME_DAYS` |
| Repair posting | once per repair key | `ledger.ts#repairLedgerOnceKey` |
| Spill cleanup | 3,600c + 15c/L, once per onset tick | `machinery.ts#machineSpillCleanupQuoteCents` |
| Upkeep haircut | up to 30% | `upkeep.ts#assetDebtHaircutPct` |

## Required progressions

| Progression | Status |
|---|---|
| Rotor/shatter/crack loss grows with worse settings and delay | Yes on both harvest paths (`combineLossFromSettings`); capped. |
| Stone/moisture loss grows with stone load/moisture/delay | Whole-field only; zoned stone path absent. |
| Wear and cold exposure compound across passes/years | Yes; lay-up protects; annual count resets by year. |
| Fuel/downtime/debt compound | Yes: fuel draw, `repairTimeDays`, upkeep debt; no negative or unsafe values. |
| Wet holding/spoilage compounds in storage | Yes: wet clocks, co-storage risk, pest growth. |
