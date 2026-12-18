# Gate 4 - Propagating

**Verdict: PARTIAL.**

Evidence class: **source-verified** for each entry point; **committed-artifact**
for spatial design detail.

## Trace tuple

| Tuple field | Value | Evidence |
|---|---|---|
| Public tool/action and schema | `get_field_status`, `get_herd_status`, `get_drainage_status`, `get_water_status`, `get_perennial_status`, `get_events`, `manage_work_windows` | registry entries named in Gate 1 |
| Registration/availability predicate | `availableToolsForState`; livestock-only tools gated by `hasDomain(state, 'livestock')` | `src/farmbench/tools/registry.ts#availableToolsForState` (1054), `#LIVESTOCK_ONLY_TOOLS` (1041) |
| Handler | read handlers project persisted state; no second authority | `src/farmbench/tools/registry/observability.ts`, `foundation.ts` |
| Engine mutation | spread writes into neighbouring fields' stands, stored lots, herds, structures and shared work orders | see spread ledger |
| Scheduler/Night caller | agronomy tick per field; livestock tick; finance Night; incidents Night | `src/farmbench/engine/agronomy.ts#createAgronomySystem`; `src/farmbench/engine/livestock.ts#createLivestockSystem` (394) |
| Persisted state | each field's own `cropStand`, `soil`, `drainage`; `inventory` lots; `livestock` herds; `structures`; `workOrders` | `src/farmbench/engine/state/types.ts` |
| Observation/alert | field alerts, herd notices, incident handoffs, work-order pause alerts | `src/farmbench/engine/observe-alerts.ts`; `src/farmbench/engine/events.ts` 1119-1142 |
| Recovery action | `respond_to_incident`, `repair_tile`, `repair_burst_pipe`, frost protection, `manage_livestock` care | Gate 7 |
| Buyer/disposal gate | `livestock-sale-gate.ts#livestockSaleGate` (471); `market-sale-paths.ts#saleRefusalFor` | **source-verified** |
| Ledger/NAV settlement | realized herd loss, incident losses, repairs; NAV through `computeNav` | `src/farmbench/engine/livestock-tick.ts` 893-910; `scoring.ts#computeNav` |
| Exact source symbol and evidence class | `src/farmbench/engine/weather.ts#hailSwathIntensity` (1576), `#fieldLocationFromId` (1556) - **source-verified** | this session |

## Spread ledger

| Path | Real? | Source |
|---|---|---|
| Swath hits one field, spares a neighbour | **yes** - each field has a stable id-derived centroid; a 600 m default band (min 50 m) returns 0 outside it | `weather.ts#hailSwathIntensity`, `#fieldLocationFromId`; `agronomy.ts` 1774-1804 |
| Hail background reaches out-of-swath fields | **yes** - `HAIL_BACKGROUND_INTENSITY_SHARE` 0.3 of regional severity, always below the kill threshold | `crop-kill-gates.ts#HAIL_BACKGROUND_INTENSITY_SHARE` (22) |
| Spray drift to neighbours | **yes** - `driftDepositionFactor` (1650) and `driftSetbackDistanceM` (1685) price downwind deposit only | **source-verified** |
| Field -> soil/water | **yes** - `settleFieldWeatherAndSoil` feeds `updateSoilWithFlux`, tile drainage and pond depth | `agronomy-field-weather.ts` 300-390 |
| Weather -> pests | **yes** - weather growth factors feed `pestPressureComponents`; rotation pressure persists through field history | `agronomy.ts#pestPressureComponents` (889); `crop-quality.ts#refinedRotationQualityFactor` (643) |
| Weather -> livestock | **partial** - thermal factor, water freeze and realized loss are live, but heat-dome uplift is not passed to `weatherForRunDay` in `livestock.ts` (426) | `livestock-tick.ts` 840-984; F-10-02 |
| Weather -> structures/machines | **yes** - `applyStructureWeatherDamage`, `applyMachineStormDamage` from storm events | `events.ts` 1180-1202 |
| Shared capacity (crew/machine) | **yes** - storm damage and incidents pause work orders; `workWindowGateForOrder` refuses operations | `scheduler/index.ts` 603-607; `labor-system.ts` 578 |
| Wind event -> lodging | **no** - lodging reads `localWeather.windMs` only; event severity is not an input | `yield.ts#lodgingPercentFromWeather` (406); `agronomy.ts` 1759-1768; F-10-11 |
| Grid quality -> harvest | **double path** - the grid qDay multiplies season cumulative quality while the scalar path already folded the same day's weather | `crop-completion-harvest.ts` 658-673; F-10-05 |

## Second hazard on weakened state

- Heat then flood: the flood tick reads the stand already carrying the heat-reduced
  history; thermal loss is explicitly amplified by `compoundLossFactor`, and
  flood multiplies physical quality per tick. **PARTIAL** because the compound
  multiplier is only applied to the thermal channel and `compoundLossFactor`
  may return the weakest active factor (F-10-03).
- Hail then wind then replant: hail and flood are physical; wind adds no crop
  term (F-10-11); replant is reachable through the incident and resets quality
  (F-10-06). **PARTIAL**.
- A swath reaches neighbouring fields while others are spared:
  **yes** by centroid geometry **[source-verified]**, with the caveat that the
  grid path uses a different swath model (`spatial/weather-field.ts#hailSwathForDay`,
  147) than the scalar path (`weather.ts#hailSwathIntensity`), with no parity
  assertion between them.
