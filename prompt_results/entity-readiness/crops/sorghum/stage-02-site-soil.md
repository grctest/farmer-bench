# Stage 2 — Site and soil: best and worst ground

**Result: fully functional** (source-verified). Gates E/R/X/F/O/S/P pass.

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| Texture → field capacity / wilting point / infiltration / conductivity | `engine/soil.ts#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture`, `#infiltrationCapacityMm`, `#hydraulicConductivityMmPerHour` | source-verified |
| pH sufficiency and trafficability gates | `engine/soil.ts#phQualityFactor`, `#isTrafficable`, `#soilTrafficabilityReason` | source-verified |
| Soil-class yield multiplier consumed at planting settlement | `engine/soil-grading.ts#soilClassYieldMultiplier`, called at `engine/crop-completion.ts:834` | source-verified |
| Compaction / stone / rain-hail variation published before commit | `tools/registry/observability.ts:639` (`trafficabilityReason`), `:648` (`compaction`); `engine/weather.ts#fieldWeather`, `hailDamageForField` | source-verified |
| Mulch/no-till residue credit reaches state | `engine/timing-curves.ts#MULCH_BONUS_CROPS` includes `sorghum` (line 1145); consumed in `engine/crop-completion.ts:995-1019` via `#establishmentBonusPct` (`engine/yield.ts#establishmentBonusPct`) | source-verified |
| Preceding small grain / sorghum raises pathogen pressure; good rotation bonus | `engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (`sorghum → sorghum_small_grain`), `#rotationPathogenPressure`, `engine/agronomy.ts:2038` (`refinedRotationQualityFactor`) | source-verified |
| Stubble flag changes residue handling at harvest | `catalog/data/crops/sorghum.json#flags`; `engine/crop-completion.ts#RESIDUE_FACTOR_BY_CROP.sorghum = 1.0`, `BUSHEL_LB.sorghum = 56` | source-verified |

## Full trace

- **Public tools.** `get_field_status` (observe, `*`, paged 25, `field_ids[]`,
  `include_zones`), `get_soil_report` (order 20), `get_zone_detail`,
  `start_work_order` (till/mulch/roll), `plant_field`. Provider schema keys are
  generated from handler reads (`tools/registry.ts#TOOL_REGISTRY`).
- **Registration/availability.** `findTool`, `providerVisibleTools`,
  `availableToolsForState` as in stage 1. Soil reads are `*`, so visible in every
  phase; field-work tools are phase-gated to M/A and require an admitted tool.
- **Handlers.** `observability.ts#getFieldStatus` publishes
  `trafficable`, `soilClass`, `trafficabilityReason`, `compaction`, `ph` and
  `soilWaterFraction`; `engine/observe-views.ts#fieldDecisionProjection` publishes
  the decision projection and next enabling tool.
- **Engine mutation.** Till/mulch/roll work orders settle through
  `engine/crop-operations.ts#applyFieldOperationCompletion` (residue retention,
  fuel/wear by `engine/tillage-policy.ts#tillagePolicyFor`). No-till refuses a
  `till` order through `#TILLAGE_FORBIDDEN_OPERATIONS` / `#tillageConflictReason`.
- **Scheduler/Night caller.** `engine/scheduler/index.ts#createSchedulerSystem`
  binds the work order; `engine/tick.ts` runs `agronomy` and `scheduler` slots.
- **Persisted state/invariants.** `FieldState.soilClass`, `.soil`, `.compaction`,
  `.trafficable`, `.tillageSystem`, `.establishmentBonusPct`; checked by
  `engine/state/invariants.ts#assertStateInvariants`.
- **Observation/alert.** `observe-alerts.ts` emits trafficability and crust
  alerts with `enablingTool` hints; `get_field_status` discloses soil class and
  trafficability before the agent commits.
- **Ledger/NAV.** Till passes post fuel/wear via `engine/ledger.ts#postLedgerEntry`;
  soil service credit enters NAV through `engine/scoring.ts#soilServiceCreditCents`.

## Drought-hedge comparison visibility

`get_field_status` publishes `waterStressKy` per field, so an agent with both a
corn and a sorghum field can compare the applied curves directly. The engine-side
Ky table itself is not a separate public tool, but `get_crop_guide` publishes the
catalog GDD basis and the drought-tolerance variety trait; the comparison is
available through field reads plus source-published constants, so the hedge is not
purely documentation.
