# Stage 4 — Decision reach

Evidence class: `source-verified`.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | PASS | `schedule_irrigation` and `irrigate_field` are provider-visible with published schemas | source-verified |
| Reachable | PASS | domain `field_work`, phase `M/A/E`, no prerequisite; gates check state, not caller claims | source-verified |
| Executed | PASS | advice → `createIrrigateWorkOrder` → `assertIrrigationOrderGates` → `checkIrrigationFeasibility` | source-verified |
| Effective | PARTIAL | the accepted depth reaches a real order, but the input advice is not decision-consequential (SENS-01) | source-verified |
| Observable | PASS | field `irrigationAdvice`, water rejection codes plus sentences and enabling tools | source-verified |
| Settled and durable | PASS | the created order is runnable (`requireRunnable: true`) or refused | source-verified |
| Repeatable and economical | PASS | refused gates return original state; no charge for an unreachable pass | source-verified |

## Trace

- **Advice-to-order tool** — `schedule_irrigation` (`src/farmbench/tools/registry/crop-animal-expansion.ts` order 146.5), domain `field_work`, phase `M/A/E`. Handler: looks up `fieldId`, refuses `FIELD_IS_ENERGY_SITE`, calls `sensorIrrigationAdvice(field, state.sensors, {yearIndex, day}, context.seed)`. If `advisedMm <= 0` returns `NO_IRRIGATION_NEEDED` with the advice; otherwise calls `createIrrigateWorkOrder(state, { fieldId, mm: advice.advisedMm })` and passes the result through `assertIrrigationOrderGates`.
- **Exported schema drift (SENS-05)** — the exported `schedule_irrigation` schema includes `mm` and `soilMoistureMm` (plus `field_id`, `dry_run`), but the handler ignores both and derives `advisedMm` from the sensor advice; it does not echo them in an `ignoredArgs` field. A caller passing a depth is silently overridden.
- **Direct path** — `irrigate_field` (`createIrrigateWorkOrder`, `src/farmbench/tools/registry-work-orders.ts:2503`) accepts `mm` in `(0, 100]`, resolves zone scope, and calls `maybeActivateCropWorkOrder(..., { requireRunnable: true })` so a pass that cannot bind resources is refused rather than booked as a charged `proposed` no-op.
- **Shared gates** — `assertIrrigationOrderGates` (`src/farmbench/tools/registry/field-work-irrigation-gates.ts`) → failed `well`/`pump` infrastructure ⇒ `IRRIGATION_ASSET_FAILED` with `enablingTool: 'repair_infrastructure_asset'`; then `checkIrrigationFeasibility` (`src/farmbench/engine/water-rights.ts:718`) in order:
  - burst pipe ⇒ `PIPE_BURST_ACTIVE` (`applyBurstFromField`, shared with settlement);
  - no right ⇒ `NO_WATER_RIGHT`; saturated soil ⇒ `SOIL_SATURATED`; bare field below wilting point ⇒ `BELOW_WILTING_POINT`;
  - right acreage ⇒ `WATER_RIGHT_ACREAGE_EXCEEDED`; annual allocation ⇒ `WATER_RIGHT_EXCEEDED`;
  - well capacity ⇒ `WELL_CAPACITY_EXCEEDED` with `suggestedMm` and `enablingTool: 'irrigate_field'`;
  - then `fieldWaterSetbackCheck` with warnings, `setbackBreach`, and a third-in-season breach recorded as a `community_complaint` violation.
- **Scheduler binding** — the created order joins `state.workOrders`; `maybeActivateCropWorkOrder` binds an operator/machine or refuses, so the order is actionable and not inert.
- **Observation** — `get_observation` field block publishes `irrigationAdvice` (`advisedMm`, `uncappedDeficitMm`, `observedMoistureMm`, `noiseMultiplier`, `confidencePct`, `sensorDerived`, `sensorCount`) at `src/farmbench/engine/observe-views.ts:4932` and `:5535`. Water rejection codes map to sentences in `WATER_REJECTION_SENTENCES` and to an enabling tool in `waterRejectionEnablingTool` (`src/farmbench/engine/observe-alerts.ts`), including `PIPE_BURST_ACTIVE → repair_burst_pipe`, right codes → `buy_water_right`, capacity → `irrigate_field`.
- **Gap (Low)** — the `irrigationAdvice` block itself carries no `enablingTool` (the adjacent water-status projection does), so an agent reading only the advice must infer `schedule_irrigation` vs `irrigate_field`.
- **Rejection behaviour** — every gate returns the original state with a specific code; nothing is charged or mutated on refusal; the `NO_IRRIGATION_NEEDED` branch is non-destructive.

## Verdict for this stage

Decision reach is implemented and safe. The stage is only partially Effective because the value of the reading (SENS-01) and the value of the service curve (SENS-02) do not hold.
