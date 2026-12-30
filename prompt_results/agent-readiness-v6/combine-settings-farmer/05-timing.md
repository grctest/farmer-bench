# 05. Timing

**Evidence class:** source-verified (no runtime probe).
**Probe parameters (not executed):** seed = run seed, `rulesetId` = `realism_v1`, opening scenario = default starting farm, horizon = 365 days / 1,460 ticks.

## Stage verdict

**Partially functional.** Booking-time gates (work window, trafficability, frost, harvest window, hand-labour crew) and completion-time physics (calibrated dry-down, shatter, moisture/delay loss, operator skill, frost risk) are all live. The gap is that a queued or proposal-activated order does not re-validate the smoke/lightning work window on the day it actually dispatches.

## Evidence matrix

| Gate | Evidence | Source | Class |
|---|---|---|---|
| Booking work-window gate | `fieldWorkToolEntries` `harvest_field` invokes `workWindowBlock(state, fieldId, 'harvest', trafficOverride)` before `createHarvestWorkOrder`; returns `PRECONDITION_FAILED` with `WORK_WINDOW_CLOSED`, reasons and `enablingTool` when closed | `src/farmbench/tools/registry/field-work.ts:695-705`; `src/farmbench/tools/work-window-gates.ts:19` | source-verified |
| Work-window verdict | `assessWorkWindow` combines smoke index (≥55 restrict, ≥35 marginal), lightning (base 0.06, summer 2×) and trafficability into `spray`/`harvest`/`outdoor` statuses with enabling tool; `workWindowGate` adds cached day and restart delay | `src/farmbench/engine/work-windows.ts:189`, `:304`, `:340` | source-verified |
| Alerts | `workWindowAlerts` raises smoke/lightning alerts and feeds `buildObservation` | `src/farmbench/engine/work-windows.ts:374`; `src/farmbench/engine/observe.ts:5509` | source-verified |
| Trafficability | `isTrafficable(soil)` (frozen ground < 2 °C or ~95% field capacity) gates booking (`FIELD_NOT_TRAFFICABLE`) and every scheduler tick (pauses with `WORK_ORDER_PAUSED`) | `src/farmbench/engine/soil.ts:684`; `src/farmbench/tools/registry-work-order-harvest.ts:255`; `src/farmbench/engine/scheduler/index.ts:986`, `:1264` | source-verified |
| Traffic override priced | `trafficOverride` disables only the trafficability leg and flows into the machinery work-weather context for mud wear/fuel uplift; it is explicit on the order/effect | `src/farmbench/engine/scheduler/index.ts:595`; `src/farmbench/engine/machinery-system.ts:284-300`, `:361-373` | source-verified |
| Harvest calendar window | `harvestWindowBlock` refuses dry bean/sugar beet dates outside their catalog window and any year-offset window beyond a 365-day horizon (`OUTSIDE_HARVEST_WINDOW`, with `requiredHorizonDays`) | `src/farmbench/tools/harvest-gates.ts:68`; `src/farmbench/tools/registry-work-order-harvest.ts:268` | source-verified |
| Frost gate | `harvestFrostOutcome` reads seeded forecast; `harvestFrostRefusal` refuses unless `frostOverride`; flagged orders persist `frostQualityRisk`, and completion multiplies value by `1 - frostQualityRisk` | `src/farmbench/tools/harvest-gates.ts` (`harvestFrostOutcome`, `harvestFrostRefusal`); `src/farmbench/tools/registry-work-order-harvest.ts:380-420`; `src/farmbench/engine/crop-completion-harvest.ts:1382` | source-verified |
| Dry-down / moisture | `estimateHarvestMoisture` → `estimateFieldHarvestMoisturePct` (temperature factor, rain pause/rewet, 35% ceiling, optional humidity/VPD and calibrated soybean EMC) | `src/farmbench/engine/harvest-moisture.ts:30`; `src/farmbench/engine/crop-completion-harvest.ts:832` | source-verified |
| Moisture/delay loss | `moistureCoupledHarvestLossPct` (0.4/pt above safe moisture, 0.5/pt below shatter threshold, 0.3/day delay) is the live loss in completion; dry-shatter is disabled in that call and priced instead through the calibrated `harvestShatterFactor` to avoid double count | `src/farmbench/engine/harvest-moisture.ts:378`; `src/farmbench/engine/crop-completion-harvest.ts:880-900` | source-verified |
| Operator skill | `workerSkillFactor(state, order.operatorId)` multiplies the settled value factor at completion | `src/farmbench/engine/workforce.ts:1342`; `src/farmbench/engine/crop-completion-harvest.ts:1464` | source-verified |
| Queued revalidation gap (C32-F2) | `activateOperationWorkOrder` does not call the work-window gate; the scheduler re-checks trafficability, operator qualification, machine state and capacity for queued/active orders, but not smoke/lightning; `workWindowGateForOrder` is only called from the resume paths (`resumeWeatherPausedOrders`) | `src/farmbench/tools/registry-work-order-activation.ts:143`; `src/farmbench/engine/scheduler/index.ts:1264`, `:1844`, `:1946` | source-verified |
| Overrides summary | `mismatchOverride`, `frostOverride`, `trafficOverride` are explicit booleans; mismatch and frost persist priced effects on `effectData`, traffic flows to wear/fuel; none is accepted as a weather-window override | `src/farmbench/tools/registry-work-order-harvest.ts:274-420` | source-verified |

## Trace

- **Booking:** `harvest_field` → `workWindowBlock` (smoke/lightning/trafficability) → `createHarvestWorkOrder` → maturity/trafficability → `harvestWindowBlock` → header/settings → frost verdict → `createOperationWorkOrder` (physics plan) → `maybeActivateCropWorkOrder` (activate immediately or leave queued).
- **Each tick:** `runScheduler` re-checks field trafficability, operator qualification/fatigue, machine capability and capacity; pauses with `paused_weather` where applicable; `resumeWeatherPausedOrders` re-runs the full `assessWorkWindow` + `autoResumeDecision` on resume.
- **Completion:** `applyHarvestCompletion` (or zoned equivalent) re-derives moisture from persisted stand/weather, applies moisture/delay/shatter/bird/exposure/frost and `workerSkillFactor` at the completion tick — not from a booking-time snapshot.
- **Durability:** timing effects persist on `effectData` and the lot (`harvestReport`, moisture, grade, `valueCentsPerUnit`); the harvest summary row records revenue/cost/net.

## Status

- Exposed: yes
- Reachable: yes
- Executed: yes (completion-time physics, not stale booking truth)
- Effective: yes for trafficability/frost/moisture/skill; **no** for re-checking smoke/lightning on queued dispatch
- Observable / recoverable: yes (alerts + enabling tools; `get_field_microclimate`/`manage_work_windows`)
- Settled / durable: yes
- **Outcome:** partially functional (C32-F2).
