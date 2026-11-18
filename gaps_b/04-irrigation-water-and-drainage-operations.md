# 04 — Irrigation, water quality, and drainage operations

Priority: **medium**. Water rights and irrigation physics exist; water system maintenance and
water quality do not.

## Why this matters

FarmBench models water rights, annual volume limits, well flow, pumping energy, pivot
uniformity, variable-rate irrigation, sensor-based irrigation advice, frost protection, and
winterisation deadlines (`lat.md/land-water.md §Water rights`, `§Irrigation hazards and frost`,
`§Irrigation timing`, `lat.md/land-water.md §Farm utilities`). Tile drainage, effective drainage
coefficients, blowouts, and drainage trafficability are also present.

What is missing is the operational and quality side:

- Is the pivot mechanically sound, and are the nozzles, tires, gearboxes, and end gun working?
- Is the well pump, filter, and backflow device functioning?
- Is the water itself suitable for irrigation, livestock, or produce?
- Does the farm have a drought contingency plan before the well runs dry?
- Is drainage being managed actively across the season, or only installed once?
- Do livestock have enough clean water in every paddock, including winter?

These are high-value agent decisions because they are preventive, they interact with weather,
and they require scheduling and verification. They also create realistic tradeoffs: a cheap
repair now vs. a crop loss later, or a water test now vs. a buyer rejection later.

## Current coverage and where it stops

| Already implemented | Where | Missing around it |
|---|---|---|
| Annual water cap, well flow, energy cost | `lat.md/land-water.md §Water rights` | Pump/filter/backflow maintenance, well yield decline, water quality |
| Pivot uniformity, variable-rate irrigation | `lat.md/land-water.md §Farm utilities` | Pivot mechanical condition, nozzle wear, tire/gearbox faults, end gun |
| Sensor irrigation advice | `lat.md/land-water.md §Farm utilities` | Soil-moisture accounting, ET-based scheduling, irrigation budget |
| Frost protection and winterisation | `lat.md/land-water.md §Irrigation hazards and frost` | Freeze damage to livestock water, burst pipe prevention beyond a single deadline |
| Tile drainage, blowouts, drainage coefficient | `lat.md/land-water.md §Drainage` | Controlled drainage, outlet management, drainage water quality, nutrient loss |
| Livestock water reserves and freeze fraction | `lat.md/livestock-systems.md §Nutrition and growth` | Trough capacity, refill rate, cleanliness, water quality, paddock distribution |
| Pond/aquaculture | `lat.md/livestock-systems.md §Routine procedures` | Pond water quality, aeration, algae, fish kills |
| Infrastructure assets include wells/pumps | `lat.md/land-water.md §Farm utilities` | Asset condition and failure already exist; link them to water operations |

## Gap inventory

### A. Irrigation system maintenance

- Pivot: tires, wheel gearboxes, drive motors, spans, joints, end gun, and corner arm.
- Nozzles and regulators: wear, plugging, pressure, and uniform application.
- Pump: impeller wear, seals, bearings, fuel/electric motor, and variable-frequency drive.
- Filters and screens: cleaning, replacement, and pressure loss.
- Valves, hydrants, and mainline leaks.
- Chemigation/fertigation backflow prevention and safety interlocks.
- Winterisation and spring start-up; the current deadline is a good start but not a full
  service event.
- Repair priority when a system fails during a critical crop stage.

### B. Water quality and testing

- Irrigation water: salinity (EC), sodium adsorption ratio (SAR), pH, hardness, bicarbonate,
  iron, manganese, and suspended solids. These affect infiltration, nozzle plugging, and crop
  stress.
- Livestock water: total dissolved solids, sulfate, nitrate, bacteria, and algae. Poor water
  reduces intake and gain.
- Produce water: microbial testing for wash/pack and pre-harvest water, linked to food safety
  (doc 07).
- Pond/aquaculture: dissolved oxygen, temperature, ammonia, pH, and algae.
- Test cost, turnaround, sampling error, and lab variation.
- Water-treatment options: filtration, acidification, chlorination, aeration, and flushing.

### C. Irrigation scheduling and drought planning

- Soil-moisture accounting by field or zone; sensor readings are already available, but an
  explicit water balance would let the agent plan, not just react.
- ET-based scheduling: crop ET, rainfall, and irrigation efficiency.
- Irrigation budget by crop stage and water right.
- Drought contingency: prioritize fields, reduce acreage, rent water, buy feed, or abandon a
  crop.
- Well yield decline or a failing pump lowers reliable flow.
- Water right curtailment or a priority call in a dry year.
- Energy cost and time-of-use pumping; the current model prices energy, but not a tariff
  schedule.

### D. Drainage water management

- Controlled drainage: adjustable outlet height to hold water in a dry year and release it in a
  wet year.
- Drainage water quality: nitrate and phosphorus loss, and the effect of drainage on downstream
  nutrient trading (currently out of scope).
- Outlet condition, sediment, beaver/rodent blockage, and freeboard.
- Saturated buffers, bioreactors, and constructed wetlands as optional conservation practices.
- Tile mapping and zone shutoff.
- Drainage design capacity vs. actual rainfall; a high-water year can exceed it.

### E. Livestock water systems

- Trough capacity and refill rate per paddock.
- Freeze protection in winter; the existing `waterFreezeFraction` is a coarse version.
- Cleanliness and algae; a dirty trough lowers intake.
- Distance to water and shade; grazing distribution.
- Pipeline leaks and pump failures.
- Emergency water hauling.
- Water rights for livestock vs. irrigation.

## Proposed implementation

### State seams

```text
WaterQualityState                // optional farm-level seam
  tests: WaterTestRecord[]       // bounded: source, day, lab, results, cost
  treatment: WaterTreatmentRecord[]
  alerts: WaterQualityAlert[]    // bounded
```

```text
IrrigationSystemState            // optional, per system or per water source
  sourceId, kind: pivot|drip|flood|pump|well
  conditionPct, nozzleWearPct, filterConditionPct
  lastServiceDay, lastWinterisationDay
  failures: IrrigationFailure[]  // bounded
  backflowTestDay?
```

```text
DrainageManagementState          // optional, per field or per drainage system
  outletHeightCm, mode: free|controlled
  inspections: DrainageInspection[]
  conservation: DrainageConservationPractice[]
```

Keep these separate from `WaterRightsState`; the right is a legal volume, the system is
physical equipment.

### Tick and Night hooks

- An `irrigation-system` tick after weather and before agronomy: compute reliable flow,
  effective uniformity, and any failure.
- Night: pump/pivot failure rolls, freeze damage, drainage outlet inspection, water test
  results, and livestock water checks.
- New streams: `water.system`, `water.quality`, `drainage`. Do not reuse the weather stream for
  equipment failures.

### Tools

- `service_irrigation` — repair or maintain a system; priced, may take days.
- `test_water` — sample a source; pay, wait, receive a noisy result.
- `treat_water` — install or dose a treatment.
- `set_irrigation_schedule` / `get_irrigation_status` — plan by field or zone.
- `inspect_drainage` / `set_drainage_outlet` — controlled drainage.
- `install_drainage_practice` — bioreactor, saturated buffer, wetland.
- `inspect_livestock_water` / `repair_livestock_water`.
- `plan_drought_response` — record priorities and triggers; not a magic action.

### Integration points

- `checkIrrigationFeasibility`, `wellCapacityMm`, `irrigationEnergyCostCents`,
  `pivotUniformityFactor`, and `variableIrrigationFactor` are the effect surface. Feed physical
  condition and water quality into those existing factors.
- `sensorIrrigationAdvice` and soil moisture can consume an ET/water-balance estimate; do not
  publish hidden truth.
- Tile drainage: `effectiveDrainageCoefficientMmPerDay` can depend on outlet condition and
  controlled-drainage mode.
- Livestock: `waterFreezeFraction`, `thirstTierForShare`, and reserve quality can depend on
  trough condition and water quality.
- Food safety: produce water tests link to doc 07; do not create a second water-test record
  type if a shared `WaterTestRecord` can serve both.
- Environmental: drainage nutrient loss can feed the existing erosion/runoff and nutrient
  accounting, not a new ledger.

### Catalog

- `IRRIGATION_SYSTEMS`: cost, capacity, maintenance interval, failure curve.
- `WATER_TESTS`: analytes, cost, turnaround, thresholds by use.
- `WATER_TREATMENTS`: cost, efficacy, maintenance.
- `DRAINAGE_PRACTICES`: cost, nutrient reduction, lifespan, eligibility.
- `LIVESTOCK_WATER_REQUIREMENTS`: gallons/head/day by species and phase, trough sizing.
- `DROUGHT_TRIGGERS`: soil moisture, reservoir level, water-right curtailment.

### Observation and alerts

- Irrigation system down or below reliable flow.
- Water test overdue or a result out of range.
- Freeze risk to a livestock water system.
- Drainage outlet blocked or waterlogging after rain.
- Water right approaching its annual cap.
- Livestock paddock without adequate water.
- Drought trigger crossed.

### Scoring and conduct

- Water quality failures reduce yield, gain, or saleability; they should not be a pure fine.
- Irrigation maintenance is a small recurring cost against a large avoided loss.
- A drought plan should be evaluated on outcome and on whether the agent actually followed its
  own triggers.
- Conduct can report water-use efficiency, water-quality compliance, and drainage stewardship.
- Exploit check: an agent should not be able to ignore a water right cap or pump a well beyond
  reliable flow without detection.

## Suggested first slice

1. One pivot with condition, nozzle wear, and a failure roll.
2. A water test for irrigation and livestock water with a threshold effect.
3. A simple soil-water balance and irrigation schedule.
4. A livestock trough check with freeze/cleanliness.
5. Controlled drainage on one field with a dry-year/wet-year decision.

## Acceptance criteria

- Absent seams are neutral; existing irrigation behavior is unchanged.
- A failed pivot or pump reduces effective water and is visible before the crop is lost.
- Water quality affects at least one of yield, livestock intake, or saleability.
- Livestock water scarcity affects intake and welfare through existing reserve paths.
- Controlled drainage changes drainage coefficient and nutrient loss deterministically.
- Invariants reject impossible flow, negative volumes, and orphaned test records.
- Water-right accounting still balances exactly.

## References to reuse

- `lat.md/land-water.md` — water rights, irrigation, drainage, infrastructure.
- `lat.md/environmental-systems.md` — manure, waste, safety, water interactions.
- `lat.md/livestock-systems.md §Nutrition and growth` — water reserves and freeze.
- `lat.md/precision-agronomy.md` — soil tests and variable rate.
- `lat.md/crops.md` — water stress and ET deficit.
- `lat.md/finance.md` — utility and repair costs.
