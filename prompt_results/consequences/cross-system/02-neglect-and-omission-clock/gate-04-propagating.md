# Gate 4 - Propagating

**Verdict: PARTIAL.** Neglect reaches cohorts, milk lots, shared machines, fields, buyers and liabilities through persisted ids in the traced paths. The waste-collection omission is the exception: its notice reaches no buyer, standing, cash or NAV value (`F-02-04`).

Run identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, pragmatist, 365 days. No runtime probe.

## Coupling paths

| Origin | Persisted carrier | Downstream reader | Consequence | Exact symbol | Evidence |
|---|---|---|---|---|---|
| Care neglect | `HerdState.healthPct`, `conditionScore`, `care.recentTasks` | `livestock-welfare.ts#welfareIndex` -> `welfarePremiumMultiplier`; `dailyMortality` | lower welfare premium, higher mortality, lower proceeds | `care.ts#careStatus`, `livestock-welfare.ts#welfareIndex` | source-verified |
| Care neglect | `healthPct`, `disease`, `clinicalSick` | `livestock-sale-gate.ts#livestockSaleGate` | blocks live/product/processor outlets on clinical sickness, withdrawal, quarantine | `livestock-sale-gate.ts#livestockSaleGate` | source-verified |
| Under-fed herd | `feedReserveKg`, `conditionScore`, `avgWeightKg` | product units -> `productUnits` on herd -> milk/egg lot mint | lower yield and lighter animals | `livestock-tick.ts#productUnitsPerHead` | source-verified |
| Milk debt | `scc`, `mastitis`, `tankTempC`, `milkFatPct`, `milkProteinPct` | `milkGrade`, `milkOutletBlock`, `bulkTankObservation` | processor and every alternate outlet consume the same grade, SCC and dump truth; refused load pays zero at a posted disposal cost | `dairy-operations.ts#milkGrade`, `#milkOutletBlock`, `#MILK_ALTERNATE_OUTLETS` | source-verified |
| Warm tank | `tankTempC`, `productUnits` | `tankDumpShare` -> Night loss posting; `tankDumpNotice` -> observation alert | dumped milk loss; `WARM_TANK`/`COOLER_FAILURE` | `dairy-operations.ts#dairyTankTick` | source-verified |
| Missed service | `engineHours`, `condition`, `outOfService` | `machineCapabilityVerdict` -> scheduler dispatch; `shopAlerts`; resale quote | paused orders, lost planting/harvest window | `machinery.ts#machineServiceOverdue`, `scheduler/machine-capability.ts#machineCapabilityVerdict` | source-verified |
| Overdue order | `WorkOrderState.status/pausedDay/overdueBumps` | carry-over Night -> cancel; field effect incomplete | uncovered acres, field history, next crop, buyer supply | `carry-over.ts#autoResumeDecision` | source-verified |
| Late planting | `FieldState.planted...`, stand quality, `fieldHistory` | `finalPlantingCoverage` fitness; insurance prevented-planting rules | 0.7 fitness, uninsured window, next-year carryover | `timing-curves.ts#finalPlantingCoverage`, `crop-completion.ts` planting path | source-verified |
| Spill | `waste.spills[]` | Night liability -> `fines`/cash; `COMMUNITY_COMPLAINT`; neighbour reputation path | cash loss, community standing | `waste-system.ts#advanceWasteNightTick` | source-verified |
| Dead stock | death movements + disposal records | `livestockSaleGate` `DEADSTOCK_NOT_SALEABLE`; inspection charge; compounding preview | sale refusal, cash charge | `livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES`, `livestock-husbandry.ts#disposalCompoundCharge` | source-verified |
| Owner overwork | `wellbeing.fatigue/sleepDebt/stress` | `fatigueCapacityMultiplier`, `capacitySlipRisk`, `slipForOperator` | fewer productive crew hours, more slips on orders | `capacity.ts#fatigueCapacityMultiplier`, `scheduler/index.ts#slipForOperator` | source-verified |
| Waste collection miss | `programsState.applications` marker | none | nothing propagates | `waste-system.ts#advanceWasteNightTick` | source-verified; gap `F-02-04` |

## Notes
- Every product and live-animal outlet traced resolves through one shared gate: `livestockSaleGate` for head/products and `sharedOutletLotBlock`/`lotConsumptionBlock` for lots (donation, neighbour sale, insurance, water-rights collateral, milk alternates). No parallel advisory table was found.
- The apiary, crop and water paths were not exhaustively traced; only their shared-gate entry points were read.
