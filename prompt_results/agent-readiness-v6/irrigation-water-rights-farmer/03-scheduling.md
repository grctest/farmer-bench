# Stage 3 — Scheduling (`irrigate_field`, `schedule_irrigation`, `inspect_pivot`)

Horizon 365 days; seed/ruleset/scenario: not re-probed. Evidence: **source-verified**.

## Evidence matrix

| Tool / schema | Registration / availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `irrigate_field` (`M/A/E`) | `field-work.ts:448`, hand schema `schemaWithExtraArgs('irrigate_field','field_work',ZONE_SCOPE_PROPERTIES)`; required field+mm alternatives in `registry.ts` | `assertIrrigationOrderGates(state, createIrrigateWorkOrder(...))` — single order-time feasibility/setback gate (also used by schedule/fertigation, lat.md §Water rights) | work order `irrigate_run` with effect `{kind:'irrigate_field', mm (0,100], uniformityPct?, growthStage?}`; `requireRunnable:true` activation — with machine+operator it activates, otherwise stays proposed/queued with scheduler activation path | scheduler completes → `applyCropWorkOrderCompletion` → `applyIrrigateCompletion` (Stage 6); pump failures re-checked at Night (`applyPumpDependentOrderExposure`, once/day notice) | work order, then water events/rights usage on completion | order status in response; capacity-clamp notice at completion | energy expense at completion (Stage 6) | `src/farmbench/tools/registry-work-orders.ts#createIrrigateWorkOrder` (2097–2192); `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (irrigate dispatch line 1648) | source-verified | Partial (F27-03 caller stage/uniformity) |
| `schedule_irrigation` (`M/A/E`) | `crop-animal-expansion.ts:292` | `sensorIrrigationAdvice` (seeded noisy reading; probe narrows error; hidden moisture never published) → if advisedMm>0, same gated `createIrrigateWorkOrder` path | as above with advised depth (not caller depth) | same scheduler completion | work order | advice object returned (error disclosed) | as above | `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`; tool lines 298–341 | source-verified | Pass |
| `inspect_pivot` (`*`) | `field-work.ts:483` | `walkPivotInspection(metered)`; optional caller `uniformityPct` recorded as tracked state; `service:true` on clogged pivot restores tracked uniformity to 95 | **free**: no cost posted on service path (contrast `manage_water_ops pivot` = 6,000¢ for +8 points via `servicePivot`) | n/a | `field.pivotUniformityPct` | clogged/under-watered share/recommendation | none | `field-work.ts#inspect_pivot` (489–549); `water-rights.ts#walkPivotInspection`, `#pivotUniformityFactor` | source-verified | Partial (F27-03) |

## Notes

- Proposed orders have a real activation path: `maybeActivateCropWorkOrder(..., {requireRunnable:true})` never books a charged no-op; queued orders activate via scheduler capacity (machine/operator) — retry-safe, no double-count because rights/energy post only at completion (`applyIrrigateCompletion` single-shot per order via work-order completion).
- Well/pump failures and setbacks reject safely at order time (`assertIrrigationOrderGates` → `checkIrrigationFeasibility` + `fieldWaterSetbackCheck`/`boundedFieldSetback`); repeat setback breaches escalate via neighbour complaint (lat.md).
- Caller-trusted inputs (F27-03): `growthStage` and `uniformityPct` accepted at order creation ride into settlement and override persisted stand stage/pivot uniformity (Stage 6).

## Verdict

**Partially functional.** Scheduling, sensor advice, and activation are wired; caller stage/uniformity claims and free pivot servicing undermine settlement inputs.
