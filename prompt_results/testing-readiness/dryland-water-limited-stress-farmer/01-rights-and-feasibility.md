# 01 — Rights and feasibility

Constraint exercised: `buy_water_right`, `acquireWaterRight`, `checkIrrigationFeasibility`,
annual limit and well flow; rejections naming the enabling tool.

## Docs (docs-verified)

- `lat.md/land-water.md#Water rights` — "Annual volume, well flow and irrigation energy cost are
  capped by water rights." Cites `LITRES_PER_ACRE_MM`, `acquireWaterRight`,
  `checkIrrigationFeasibility`, `irrigationEnergyCostCents`, `DEFAULT_ANNUAL_LIMIT_ML`,
  `DEFAULT_WELL_FLOW_LPM`, `DEFAULT_ENERGY_KWH_PER_ML`, `pivotUniformityFactor`.
- `lat.md/land-water.md#Water rights` also states `ensureFieldWater` lazily creates a right/well
  only when `parcelSupportsIrrigation` sees a pivot or `home_yard`, and that the lazily created
  well's flow is right-derived (curtailment-adjusted annual volume / crop year, capped at 3,000 LPM).
- `lat.md/tool-catalog.md#Water and advanced systems` — `waterToolEntries` covers water-right
  acquisition, well testing and status.

## Source (source-verified)

`src/farmbench/engine/water-rights.ts`:

- `LITRES_PER_ACRE_MM = 4_046.8564224`; `DEFAULT_ANNUAL_LIMIT_ML = 25`;
  `DEFAULT_WELL_FLOW_LPM = 3_000`; `DEFAULT_ENERGY_KWH_PER_ML = 1.8`;
  `DEFAULT_ELECTRICITY_CENTS_PER_KWH = 12`; `DEFAULT_PUMP_EFFICIENCY = 0.65`.
- `acquireWaterRight` creates one field-scoped right (`WR-<field>`) with `expiresYearIndex =
  yearIndex + max(1, years)`, carries `usedMl` clamped to the new limit, and a well at 0.65
  efficiency and condition 100.
- `checkIrrigationFeasibility` order: burst gate → `ensureFieldWater` (`NO_WATER_RIGHT`) → soil
  saturation / below-wilting → acreage → remaining annual volume → remaining well capacity.
- `WELL_CAPACITY_EXCEEDED` carries `suggestedMm`, `enablingTool: 'irrigate_field'`,
  `remedies: ['reduce_mm','split_across_days','end_drought']`.
- `applyIrrigateCompletion` re-runs the gates at settlement and clamps `appliedMm` to
  `min(right, well)`; over-allocation records an `irrigation_allocation` violation.

`src/farmbench/tools/registry/water.ts`:

- `buy_water_right` (order 104, phase `M/A/E`): validates `fieldId`, `sourceId`, optional `acres`
  (validated then ignored — echoed in `ignoredArgs`), `years` (≤ `MAX_WATER_RIGHT_YEARS = 10`).
  Price: `annual_limit_ml*2500*years + max_flow_lpm*100*years + field.acres*1000`.
  Drought-zero deliverable capacity is refused as `SOURCE_UNAVAILABLE_DROUGHT`.
- `test_well` (order 105, phase `M/A/E`): 25,000 c, +5 condition (clamped 100), stamps
  `lastTestYearIndex`/`lastTestDay`.
- `get_water_status` (order 103, phase `*`): rights, well capacity, remaining litres, per-field
  winterisation/burst, options.
- `parityWellCapacityLpm` — domestic well on `home_yard` compares to catalog reliable flow (138 LPM),
  not the 3,000 LPM default.

`src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` — single
order-time gate shared by `irrigate_field`, `schedule_irrigation`, `schedule_fertigation`; failed
well/pump returns `IRRIGATION_ASSET_FAILED` (enabling `repair_infrastructure_asset`); repeats
setback breaches feed `recordViolation(community_complaint)`.

## Runtime (runtime-probed, seed 1, day 1)

| Call | Outcome |
|---|---|
| `buy_water_right {sourceId:'river_surface_right'}` | `OK`, 282,000 c, 80 ML, 315 LPM; warning `capacity_regression:provisional-default-3000->315 LPM` |
| `test_well {}` | `OK`, 25,000 c |
| `irrigate_field 20 mm` | `WELL_CAPACITY_EXCEEDED` (remaining 2.802 mm, suggestion 2.8) |
| `irrigate_field 2 mm` | `OK` → work order `WO-001` `irrigate_run`; soil water unchanged at order time |
| `get_water_status` | `OK`, right/well/field rows published |

The lazily implied farmstead well (25 ML/year) is `(25e6)/(365*1440) ≈ 47.6 LPM` → ~0.42 mm/day
over 40 acres. The bought surface right raises the day rate to 2.80 mm/day and the season cap to
494 mm over 40 acres. The limit is real and binds a normal pass on the opening farm.

## Observations

- Rejections do name the enabling tool (`buy_water_right`, `irrigate_field`,
  `repair_infrastructure_asset`, `repair_burst_pipe`).
- `buy_water_right` accepts then ignores a caller `acres` value (always whole-field) and reports it.
  Low-impact, but an agent requesting a partial-field right sees `requestedAcres` and `ignoredArgs`
  rather than a refusal.
- `test_well` has no cooldown; repeated calls can reach condition 100 for 25,000 c per +5.
