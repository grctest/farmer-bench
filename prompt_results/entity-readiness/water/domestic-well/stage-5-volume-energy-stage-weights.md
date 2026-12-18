# Stage 5 - Volume, energy and stage weights (domestic well)

**Verdict: Partially functional** [source-verified]. Every named helper is live and feeds persisted field water and the electricity posting: litres-per-acre-mm, the 1,440-min/day well capacity with the drought cut, kWh per pumped ML over pump efficiency, the integer cent tariff, and the stage-weight table. The defect is that the stage weight multiplies the depth that infiltrates, so a peak-stage pass adds up to 50% more soil water than it pumped while the right and the meter only see the pumped depth.

Persona record: seed `3`, ruleset `standard`, opening `home_place_40`, 365-day horizon. Runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | `irrigate_field` schema admits `mm`/`depthMm`/`depth_mm`, `uniformityPct`, `growthStage`; `get_water_status` admits planned depth only through the dispatch schema, not the provider schema (DW-13). |
| Reachable | partial | Requires a completed `irrigate_run` order, which requires the pivot machine (DW-04); the free implicit right (DW-01) supplies the water without a purchase. |
| Executed | pass | `engine/crop-completion.ts#applyIrrigateCompletion` runs on work-order completion, recomputes capacity and remaining right, clamps, writes soil water, appends an `IrrigationEventState`, and posts the utilities entry. |
| Effective | partial | Capacity, right and energy are real constraints; stage weight and VRI inflate the soil-water side beyond the pumped volume (DW-07). |
| Observable | pass | `IRRIGATION_CAPACITY_CLAMPED`, `IRRIGATION_OVERAPPLICATION`, `PIVOT_UNIFORMITY`, `WATER_CALLER_INPUT_IGNORED` notices; the event carries `volumeMl`, `energyKwh`, `costCents`, optional `wastedWaterMm`; `get_water_status` and `waterBudget.irrigation` publish capacity and settled events. |
| Settled | pass | One balanced `utilities` debit / `cash` credit in whole safe-integer cents. A zero-delivery completion posts nothing. |
| Repeatable | pass | Each pass re-reads capacity minus today's pumped litres and the remaining annual allocation; the event history is bounded at 400. |

## Trace

| Seam | Detail |
|---|---|
| Tool/schema | `irrigate_field` (`field_work.irrigate`, order 15.1, `M/A/E`), hand-written closed schema with zone scope. `schedule_irrigation`/`schedule_fertigation` reach the same settlement but their provider schemas are stripped (DW-03). |
| Registration/availability predicate | Admitted; `M/A/E`; no state predicate. |
| Handler | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` -> `createIrrigateWorkOrder` -> `assertIrrigationOrderGates`; completion via `src/farmbench/engine/crop-completion.ts#applyIrrigateCompletion`. |
| Engine mutation | `irrigationVolumeLitres`, `wellCapacityMm`, `irrigationEnergyKwh`, `irrigationEnergyCostCents`, `irrigationStageWeight`, `pivotUniformityFactor`, `fieldWaterSetbackCheck`, `settleVariableIrrigation`; writes `fields[i].soil.waterMm`, optional zone `soilWaterMm`, `water.rights[].usedMl`, `water.irrigationEvents`, `water.lastIrrigationYearIndex/Day`. |
| Scheduler/Night caller | Scheduler completes the order in any phase; `applyIrrigateCompletion` is invoked by `crop-completion.ts` dispatch (line ~1770). No Night-only dependency. |
| Persisted state/invariants | `IrrigationEventState` (id `IRR-<order>`, fieldId, yearIndex, day, volumeMl, energyKwh, costCents, wastedWaterMm?), right `usedMl`, well unchanged. `assertWater` enforces `usedMl <= annualLimitMl` and non-negative finite event fields with integer cents. |
| Observation | Notices listed above; `waterBudget.irrigation` sums the year's events per field; `get_water_status.fields[]` publishes `wellCapacityMmAtAcres` and `pumpedTodayMm` from the same capacity basis. |
| Ledger/NAV settlement | `utilities` debit / `cash` credit `costCents`; `finance.cashCents` mirrors the ledger. No NAV effect. |
| Exact source symbols | `src/farmbench/engine/water-rights.ts#LITRES_PER_ACRE_MM` (4,046.8564224), `#LITRES_PER_ML`, `#irrigationVolumeLitres`, `#wellCapacityMm`, `#irrigationEnergyKwh`, `#irrigationEnergyCostCents`, `#IRRIGATION_STAGE_WEIGHTS`, `#irrigationStageWeight`, `#irrigationWindowAdvice`, `#DEFAULT_PUMP_EFFICIENCY`, `#DEFAULT_ENERGY_KWH_PER_ML`, `#DEFAULT_ELECTRICITY_CENTS_PER_KWH`, `#applyIrrigateCompletion`, `#pumpedTodayLitres`; `src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation`. |
| Evidence class | source-verified. |

## The arithmetic for the domestic well (source-verified)

- Volume: `mm x acres x 4046.8564224` litres. 1 mm on 40 ac = 161,874.26 L = 0.16187426 ML.
- Well capacity at no drought, condition 100, 138 LPM, 40 ac: `138 x 1440 / (40 x 4046.8564224) = 1.2275 mm/day`. At full drought (`availability 0.75`): `0.9206 mm/day`.
- Energy: `ML x (1.8 / 0.65) = 2.76923 kWh/ML`; cost `round(kWh x 12)` cents. One ML costs `round(33.2308) = 33` cents; 25 ML costs 831 cents ($8.31).
- Stage weight examples from the table: corn flowering 1.5, corn grain fill 1.25, soybean grain fill 1.4, potato grain fill 1.4, sugar beet vegetative 1.3, seedlings 0.7, mature/failed 0.5; every other stage 1.

## The stage-weight defect (DW-07)

`applyIrrigateCompletion` computes `deliveryFactor = stageWeight x uniformityFactor x setbackEfficacy` and then adds `effectiveMm = appliedMm x deliveryFactor` (or the acreage-weighted VRI result further multiplied by the same factor) to the soil, capped by field capacity. The right's `usedMl` and the energy posting use `appliedMm`. So at corn flowering, 10 mm pumped costs and meters 10 mm but infiltrates 15 mm; with a 1.5 VRI zone factor the compounded value reaches 22.5 mm. The over-application notice (`IRRIGATION_OVERAPPLICATION`) fires only when the inflated depth exceeds what field capacity can retain, so in a deficit soil the extra water is silently retained. This is a physical-water mint even though the cash meter is honest.

Minor observation (not ranked): because energy is rounded to whole cents, a very small pass (for example 0.1 mm on 1 acre = 0.0011 kWh) rounds to 0 cents. The work order's labour/machine hours still cost, so this is not an exploitable free loop by itself.

## Findings

- **DW-07 (Medium)** - stage weight (and VRI) inflate infiltrated depth without extra right use or energy. See [findings-and-fixes.md](findings-and-fixes.md#dw-07).
