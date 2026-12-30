# Stage 3 — Best and worst field conditions

**Stage verdict: Partially functional** (source-verified).

The trafficability and cold-seedbed gates are real and refuse a `plant` order;
the agent sees soil temperature, saturation/water-filled pore space and
trafficability before committing. The mud/frozen/forced wear multipliers are
live. Two gaps: the direct `FIELD_NOT_TRAFFICABLE` rejection does not name an
enabling tool (F-10), and forcing work is allowed (documented "free will") with a
priced wear/fuel uplift rather than a hard refuse — which matches the prompt's
"applied when an agent forces work".

## Evidence matrix

| Check | Source symbol | Evidence | Result |
|---|---|---|---|
| `soilTrafficabilityReason` gate on `plant` (whole and zoned) | `registry-work-order-planting.ts` (~921, ~1901) | source-verified | Pass |
| refusal code `FIELD_NOT_TRAFFICABLE` | same | source-verified | Pass |
| `trafficOverride` free-will override | same | source-verified | Pass (documented) |
| frozen field paused at Night | `machinery-system.ts` `frozenPaused` / `pauseWorkOrder` | source-verified | Pass |
| `weatherWearMultiplier` mud 2.5 / frozen 1.6 / forced 1.5 | `machinery.ts#weatherWearMultiplier` (line 166) | source-verified | Pass |
| weather context is field soil-based | `machinery-system.ts#workWeatherContext` | source-verified | Pass |
| soil temperature/moisture visible before commit | `observe-views.ts` (`trafficable`, `soilTemperatureC`, `waterFilledPoreSpace`, `saturation`) | source-verified | Pass |
| cold-seedbed zero-yield block | `COLD_SEEDBED_ZERO_YIELD` | source-verified | Pass |
| frost gate / `FROST_RISK` | `plantingFrostAssessment` | source-verified | Pass |
| 6.1 m / 5 ac/h drives the real window | `planOperationCapacity` (`acres_per_hour`) | source-verified | Pass |
| working width/speed in observation | `get_machinery_status` `workingWidthM`, `workingSpeedKph`, `acresPerHour` | source-verified | Pass |
| promotion `FIELD_NOT_TRAFFICABLE` notice has enabling tool | `observe-alerts.ts#NOTICE_TOOL_BY_CODE` (`end_day`) | source-verified | Pass |

## Complete trace

- **Public tool / schema:** `plant_field` with `fieldId`, `trafficOverride`
  (free-will), `acres`, `seedUnits`, population/depth args; read tools
  `get_field_status`, `get_weather_forecast`, `get_observation`.
- **Registration / availability:** field-work registry, phase `M/A/E`; field
  read tools always available (`*`).
- **Handler:** `soilTrafficabilityReason(field.soil)` computed from
  `field.soil`; blocked unless `field.trafficable` and reason is
  `trafficable` or `trafficOverride`. `plantingSeedbedAssessment` cold gate:
  `predictedSeedQuality <= 0` → `COLD_SEEDBED_ZERO_YIELD`. `plantingFrostAssessment`
  → `FROST_RISK`/`requiresOverride`.
- **Engine mutation:** order carries `trafficOverride` (when set) into
  `effectData.trafficOverride`; `workWeatherContext(..., trafficOverride)`
  yields `trafficOverride: true` for `weatherWearMultiplier` (base × 1.5) and
  `terrainFuelUplift` (+0.10).
- **Scheduler / Night:** Night pass scans active progressed orders; a field
  whose soil is `frozen` (and no override) is paused with `FROZEN_GROUND`
  notice (`addNoticeOnce`, enabling tool `end_day`); forced work continues and
  takes the +1.5 wear / +10% fuel.
- **Persisted state:** `fields[].soil.{temperatureC,waterMm,fieldCapacityMm,saturation}`,
  `field.trafficable`, `workOrders[].trafficOverride`,
  `machine.mudWorkHours`, `machine.weatherWearDeltaPct`.
- **Observation / alert:** field read publishes `trafficable`,
  `soilTemperatureC`, `waterFilledPoreSpace`, `saturation`; `FROZEN_GROUND`,
  `FIELD_NOT_TRAFFICABLE`, `COLD_SEEDBED_*` notices carry enabling tools.
- **Ledger / NAV:** forced/mud work raises wear → lower resale/NAV at Night;
  terrain fuel uplift reaches the tank draw via `terrainFuelUplift` (yes, it is
  added in the live call).
- **Invariants:** invariants check machine condition bounds and work-order
  bounds after each invoke.

## Findings touching this stage

- F-10 (Low): the direct `FIELD_NOT_TRAFFICABLE` refusal payload lacks
  `enablingTool` (the notice path does supply one).
