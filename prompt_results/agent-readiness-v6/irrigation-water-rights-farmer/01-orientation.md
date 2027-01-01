# Stage 1 — Orientation

> **Audit snapshot (2026-12-29).** This document preserves the original audit evidence.
> Remediation status for IRR-01..IRR-11 is in [findings-and-fixes.md](findings-and-fixes.md)
> (§ Implementation status) and [verification.md](verification.md).

**Scope:** `get_water_status` (`*`), `get_field_status` (`*`), `get_weather_forecast` (`*`),
`get_climate` (`*`), `get_upcoming_obligations` (`*`): can the agent see rights, wells, annual
use, drought-adjusted flow, stage windows, frost outlook, energy costs, the payable wall and the
next enabling tool before water is committed?

**Frame:** seed not executed (static audit; no dispatcher probe); ruleset `realism_v1`;
difficulty `standard`; opening = default `buildStartingState` (40-ac `home_place_40` lease,
field `F-001` with two opening strip zones + `gridRef`); horizon 365 days.

## Evidence matrix

| Capability | Public tool/action & schema | Registration & availability | Handler | Engine / state read | Persisted state + invariants | Observation / alert | Ledger / NAV | Exact symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Water desk | `get_water_status`; generated fallback schema (`fallbackArgKeysFor`); no required args | `waterToolEntries` order 103, domain `water`, phase `*`; no `available`/`prerequisite` predicate | inline `invoke` | `state.water`; `droughtSeverityForState`; `irrigationWindowAdvice`; `winterisationStatus`; `burstActive`; `wellCapacityMm`; `remainingMlForRight`; `selectWaterSource` | read-only; `assertWater` guards `rights`/`wells`/`irrigationEvents`; no mutation | `water.rights/wells/irrigationEvents`, `rights[].remainingLitres`, per-field `windowAdvice`, `winterisation`, `burst`, `wellCapacityMmAtAcres`, `pumpedTodayMm`, `projectedEnergyCostCents`, `recommendedSourceId`, `sources[]`, `recommendationBlocked.enablingTool` | none | `src/farmbench/tools/registry/water.ts#waterToolEntries`; `src/farmbench/engine/water-rights.ts#remainingMlForRight`, `#fieldWaterBudgetView`, `#irrigationWindowAdvice`, `#winterisationStatus`, `#wellCapacityMm` | source-verified |
| Field water budget | `get_field_status`; schema adds `fieldId`/`field_id`, paging | `observabilityToolEntries` order 1.5, phase `*` | `getFieldStatus` | `fieldWaterBudgetView(state, field)` | read-only | `fieldWaterBudget` (`rightsMl`, `usedMl`, `remainingMl`, `wellCapacityLpm`, `droughtAdjustedWellCapacityLpm`, `droughtSeverity`, `windowAdvice`, `winterisation`, `waterPriorityAdvisory`); `frostHardinessC`; trafficability | none | `src/farmbench/tools/registry/observability.ts` (`fieldWaterBudget: fieldWaterBudgetView(...)`); `src/farmbench/engine/water-rights.ts#fieldWaterBudgetView`, `#waterPriorityAdvisory` | source-verified |
| Weather forecast | `get_weather_forecast`; horizon 0-7 days | `observeToolEntries`, phase `*` | inline | `forecastWeatherWithConfidence`, `weatherForField` | read-only | p10/p50/p90 bands per day, `tMinC` low drives frost planning | none | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (order 557); `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` | source-verified |
| Climate regime | `get_climate` | `advancedSystemsToolEntries`, phase `*` | inline | `state.climate`, `loadClimateCatalog` | read-only | active regime, history, catalog definition | none | `src/farmbench/tools/registry/advanced-systems.ts` (`get_climate`); `src/farmbench/engine/weather.ts#createClimateSystem` | source-verified |
| Payable wall | `get_upcoming_obligations` | `financeToolEntries`, phase `*` | inline | `upcomingObligationItems` | read-only | horizon-sorted payables; also `Observation.cashFlow` | none | `src/farmbench/tools/registry/finance.ts` (`get_upcoming_obligations`); `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` | source-verified |
| Winterisation read | `get_winterisation_status` | `infrastructureToolEntries`, phase `*` | inline | `winterisationStatus`, `hasIrrigationSystem`, `burstActive` | read-only | per-field `winterised`, `overdue`, `dueDay`, `daysUntil`, `burstActive`, `enablingTool` (`repair_burst_pipe` / `winterise_irrigation`) | none | `src/farmbench/tools/registry/infrastructure.ts` (order 59.97) | source-verified |
| Freeze outlook | top-level `Observation.infrastructure.winterisation` | built into `buildObservation` | `buildObservation` | `winterisationFreezeForecast` | read-only | `deadlineDay`, `dueCount`, `forecastMinC`, `freezeRiskTonight`, `burstCostEstimateCents`, `basis: advisory-forecast` | none | `src/farmbench/engine/observe-views.ts` (`winterisation: {...}`); `src/farmbench/engine/observe.ts#buildObservation` | source-verified |

## Trace

1. **Exposed.** Each tool has exactly one registry entry (`TOOL_BY_NAME` asserts uniqueness), the
   stated phase and domain, and no placeholder flag. `exportToolSchemas` emits one closed schema
   per admitted tool; `get_water_status`/`get_field_status`/`get_weather_forecast`/`get_climate`/
   `get_upcoming_obligations` are admitted by `isAgentAdmitted`.
2. **Reachable.** None of the five reads carries an `available` predicate or a `prerequisite`
   domain gate; they are callable from any phase with no cash, inventory or certification.
3. **Executed.** All are pure readers (`state` returned unchanged). They resolve drought
   severity from the active event (`droughtSeverityForState`), not caller input, and read
   persisted `field.cropStand.stage` for `windowAdvice`.
4. **Effective.** The agent sees: per-field rights/use/remaining (`fieldWaterBudget`), the
   drought-adjusted well capacity at the field's acres (`wellCapacityMmAtAcres`), the day's
   pumped depth (`pumpedTodayMm`), the growth-stage weight and peak stages (`windowAdvice`),
   frost hardiness (`frostHardinessC`), estimated energy cost for a planned depth
   (`projectedEnergyCostCents`, advisory), the winterisation deadline and freeze outlook, and
   the next enabling tool on blocked recommendations (`enablingTool: buy_water_right`).
5. **Observable and recoverable.** Reads are side-effect free. Blocked source recommendations carry
   `recommendationBlocked.reason` and `enablingTool`.
6. **Settled and durable.** No ledger, NAV or state mutation; nothing to settle.
7. **Repeatable.** Every read is derived from persisted state, so the same views work for a second
   irrigation cycle and a second crop year.

**Gaps visible at this stage**

- Before any water right exists, the right and well are created lazily by
  `ensureFieldWater` only when an order/feasibility check runs. `get_water_status` therefore
  reports `wellCapacityMmAtAcres = 0` and no well for `F-001` on the first call, even though the
  parcel's `home_yard` feature will grant a 25 ML default right. `recommendedSourceId` still
  names a source, so this is friction rather than a dead end (**IRR-09**).
- The `projectedEnergyCostCents` / `settledCostCentsPerMl` readouts assume
  `DEFAULT_PUMP_EFFICIENCY` (0.65) instead of the field's actual well efficiency (**IRR-09**).
- There is no pre-freeze alert that names `manage_water_ops action:frost`; the only frost alert
  (`waterOpsAlerts`) fires after an arm is already due. The agent must read the forecast/field
  status and decide for itself (**IRR-04**).

**Stage verdict:** exposed and reachable; orientation is materially complete for the water
decision. Evidence class: `source-verified`; no runtime probe.
