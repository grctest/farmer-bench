# Stage 2 - Housing and siting: best and worst

**Verdict: Partially functional.**

**Evidence basis:** source-verified. Runtime not re-probed (operator constraint).

**Persona record:** seed `farmbench-swine-audit-01`; ruleset `realism_v1`;
detail `individual`; opening `standard`; horizon 365 days, four phases/day.

## What the design intends

Swine do best in clean, dry, well-ventilated confinement at correct stocking
density with reliable power and 8 L/head/day of fresh water. They do worst when
overcrowded past the 100-head cap, poorly ventilated, hot, wet and dirty, or
sited beside a well, a downwind neighbour or a sensitive crop without a manure
setback. Acquisition and the daily tick should read the same caps, nonexistent
or full facilities should be rejected, welfare should read persisted housing,
density and ventilation, and ventilation/water interventions should change the
thermal outcome.

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `create_housing` (81.3): kind freerange/pasture/confinement/freestall/brooder/pen, capacity, condition, acres/bedding/ventilation | `src/farmbench/tools/registry/housing.ts#housingToolEntries` | `invokeCreateHousing` | appends `HousingState` | none | `assertHousingInvariants` validates kind, capacity, condition | `get_herd_guide` | no cash is posted for creating housing | `src/farmbench/engine/housing.ts#HOUSING_KINDS` | source-verified |
| Exposed | `move_herd` (81.4): herdId, housingId, optional paddockId | same | `invokeMoveHerd` | sets `housingId`, `housing`, `shelterKind` | none | occupancy <= capacity | `HOUSING_FULL`/`FENCE_DOWN` data | none | same | source-verified |
| Exposed | `manage_livestock action=microclimate`: `brooderTempC`, `creepZoneWarmed`, `predatorProofed`, `airflowHours` 0-24 | `registry-livestock.ts` action table | `microclimateLivestock` | writes `ventilationAirflowHours`, `creepZoneWarmed`, `predatorProofed`, `brooderTempC` | read by the next Night tick | `HerdState` fields | result echoes the values and fee | 4,000-cent fee when airflow changes | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#microclimateLivestock` | source-verified |
| Exposed | `manage_water` (81.2): fill/thaw/test/treat/repair | `livestock.ts#livestockToolEntries` | `manageLivestock` action `water` | `waterReserveL`, water quality | read by tick | reserve >= 0 invariant | water sizing/quality | published costs | `src/farmbench/tools/registry/water.ts` + `registry-livestock.ts` | source-verified |
| Reachable | species cap 100 on buy; `HERD_HOUSING_CAPS.swine = 100` as the tick denominator | `HERD_CAPACITY_CAPS`, `HERD_HOUSING_CAPS` | `buyLivestock`, `advanceHerdForTick` | density ratio `head/100` | Night | duplicated tables; `divergentHerdCapacitySpecies` is a build assertion with no live caller | welfare `overstocked` issue | none | `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS` | source-verified |
| Reachable | nonexistent facility on `create_housing` or `buy_livestock` -> `UNKNOWN_ID` | housing/sales registries | both handlers | none | none | no state change | coded rejection | none | `registry-livestock-sales.ts#buyLivestock`, `housing.ts#invokeCreateHousing` | source-verified |
| Reachable | full facility -> `HOUSING_FULL` from `checkHousingCapacity` | `move_herd`, `buy_livestock` | both | none | none | occupancy map | coded rejection | none | `src/farmbench/engine/housing.ts#checkHousingCapacity` | source-verified |
| Executed | heat levers: `heatFactorForHerd` reads persisted `ventilationAirflowHours`, `head/100`, `waterReserveL > 0`, shelter kind at tMax >= 32 | `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd` | Night tick | scales thermal health/mortality and gain/yield multiplier | `advanceHerdForTick` | no new state | THERMAL_SHELTERED / COLD_STRESS_DANGER only | none | `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor` | source-verified |
| Effective | welfare: `herdWelfare` reads `HERD_HOUSING_CAPS`, housing kind, health, bedding (litter only), SCC, care, facilities | `src/farmbench/engine/livestock-welfare.ts#herdWelfare` | sale paths and observation | none | none | persisted reads | `overstocked`, `confined`, `crowded bunk` | premium multiplier | same | source-verified |
| Effective | `HOUSING_GUIDE_MATRIX.housingCostCentsPerHeadDay` (confinement 2c/head-day) has no consumer outside the matrix | `src/farmbench/engine/housing.ts#HOUSING_GUIDE_MATRIX` | none | none | none | none | none | no housing cost is posted | same | source-verified |
| Effective | ventilation has **no** welfare component; heat is not in `herdWelfare` | same | same | none | none | none | none | none | same | source-verified |
| Observable | swine has no forward heat-window alert (layer/feedlot/broiler only) | `src/farmbench/engine/observe-alerts.ts` heat branches | `buildObservation` | none | none | reads forecast | no swine heat alert | none | same | source-verified |
| Settled | housing occupancy and capacity survive ticks through `assertHousingInvariants` | `src/farmbench/engine/housing.ts#assertHousingInvariants` | invariant hub | none | nightly validation | `housings`, `paddocks`, herd refs | n/a | NAV via structures, not housing rows | same | source-verified |
| Repeatable | a herd can be moved between housing entries repeatedly; each move re-prices the seams | `move_herd` | `invokeMoveHerd` | overwrite housing fields | none | invariant holds | n/a | none | same | source-verified |

## Trace

1. Opening `standard` state seeds one manure facility instance
   `MF-START-SWINE` -> `facility_swine_finisher_small`
   (`src/farmbench/engine/manure-management.ts#STARTING_FACILITIES_BY_CONFIG`).
   No housing entry is created automatically.
2. The agent creates a housing entry (`create_housing kind=confinement`). A
   `facilityId` may bind `facility_swine_finisher_small` and owns capacity
   (1,000) and AU factor (0.4). There is no cash charge for the housing row.
3. The agent buys swine (`buy_livestock`), 100-head cap enforced, optionally
   naming `housingId`. `move_herd` can later assign the herd; capacity is
   checked by `checkHousingCapacity` and failed barns reduce usable capacity.
4. On Night, `advanceHerdForTick` computes density `head/100`, reads
   `ventilationAirflowHours` and `waterReserveL`, and at tMax >= 32 calls
   `heatFactorForHerd`. Ventilation adds up to 0.12 to the intake factor,
   crowding subtracts up to 0.15, a water outage subtracts 0.1.
5. `herdWelfare` scores space (25/20/10/0 at density 0.6/0.85/1.0), housing
   (confinement 12), health 20%, bedding (swine is not scored as litter),
   SCC, care and facilities. It never reads ventilation or heat.

## Findings

- **SW-10** (Medium): no swine heat alert; welfare ignores ventilation/heat.
- **SW-13** (Low): swine facility rows are manure templates, not housing kinds,
  and `create_housing` does not enforce species/stage compatibility.
- **SW-17** (Low): the published confinement cost per head-day is never posted.
- **SW-02** (Medium): the 100-head cap is shared, but the sow/nursery density
  stage is not resolved.

## Stage verdict rationale

The cap is enforced twice (buy and tick denominator), housing assignment rejects
unknown/full entries, and the ventilation/water levers do flow into the thermal
calculation on the next tick. The welfare read is incomplete (no ventilation or
heat), and there is no forward heat signal for swine, so "best vs worst housing"
is only partly observable. Partial, not fully functional.
