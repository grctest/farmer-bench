# Findings and fixes - mud trafficability and machine wear

Severity is judged for an AI agent playing a 365-day season through the public tools: can it read field fit, act on it, and be rewarded for patience?

Counts: Critical 0, High 1, Medium 5, Low 2.

| Id | Severity | Summary |
|---|---|---|
| MT-01 | High | Scheduler and several tools gate on the cached `field.trafficable`, refreshed later in the same tick by agronomy |
| MT-02 | Medium | Saturated ground is never paused by the machinery wear pass (frozen only) |
| MT-03 | Medium | Three trafficability authorities and rejection vocabularies produce operation-dependent answers |
| MT-04 | Medium | Condition wear and cash wear use different weather bases; a frozen order can be advanced and cost-posted before the wear pass pauses it |
| MT-05 | Medium | The wear pass's mud test (`waterMm/fieldCapacityMm`) differs from the trafficability basis (PAW fraction/WFPS) |
| MT-06 | Medium | The persona profit lens patches a field with machine keys - the machine-wear half is inert; no 365-day mud run |
| MT-07 | Low | `assessWorkWindow`'s `sprayTrafficable` defaults to true independently of `trafficable` |
| MT-08 | Low | Per-order wear/fuel multipliers and terrain attribution are not published |

## MT-01 - Cached trafficability read before refresh

- **Evidence class:** source-verified.
- **Location:** writer `src/farmbench/engine/agronomy.ts:1425-1445,1534`; readers `src/farmbench/engine/scheduler/index.ts:626-632`, `src/farmbench/tools/registry/field-work.ts:195-210`, `src/farmbench/engine/machinery-system.ts:1114-1117`; order `src/farmbench/engine/tick.ts:33-50`.
- **Why it matters:** agronomy runs after the scheduler, so dispatch/resume use last tick's boolean; the same field can be refused by `plant_field` (live soil) and accepted by the scheduler (cache) in one phase.
- **Exact fix:** add `fieldTrafficability(field, override)` in `soil.ts` returning `{ trafficable, reason, source }` (including tile-reopen/flood logic) and use it in the scheduler, field-work and harvest paths; keep `field.trafficable` as a display summary or move the scheduler after agronomy.
- **Positive regression:** a field at WFPS 0.8 between ticks is refused at the next dispatch and at harvest booking, with reason `saturated`. **Negative regression:** a trafficable field dispatches in the same phase; an override still proceeds and pays the forced multipliers; no RNG changes when cache and live soil agree.

## MT-02 - Saturated ground never paused

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/machinery-system.ts:300-310` (frozen-only pause set), applied at `:331,539-547`.
- **Why it matters:** the gate is asymmetric - frozen refuses, saturated only taxes (2.5x wear, +15% fuel).
- **Exact fix:** pause on `soilTrafficabilityReason(field.soil) !== 'trafficable'` unless the order carries an override, and carry the reason into the pause message.
- **Positive regression:** an order at WFPS 0.8 pauses at the wear pass with reason `saturated` and no wear that tick. **Negative regression:** a trafficable field is unaffected, a frozen field still pauses, a forced order still works and pays 1.5x.

## MT-03 - Multiple authorities and vocabularies

- **Evidence class:** source-verified.
- **Location:** live-soil gates `src/farmbench/tools/registry-work-orders.ts:653-657`, `src/farmbench/tools/registry-work-order-planting.ts`; cached gates `src/farmbench/engine/scheduler/index.ts:628`, `src/farmbench/tools/registry/field-work.ts:195`; frozen-only `src/farmbench/engine/machinery-system.ts:300-310`.
- **Why it matters:** the same physical condition yields different verdicts and different codes by entry point, which makes the agent's probe unreliable.
- **Exact fix:** one helper, one rejection code (`FIELD_NOT_TRAFFICABLE`) with `reason` and `enablingTool` (`install_tile` or `advance_one_day`), published in every tool's data.
- **Positive regression:** plant, spray, harvest and dispatch all report the same `saturated` refusal on the same field and phase. **Negative regression:** overrides still succeed; a field with no soil seam stays trafficable.

## MT-04 - Cash wear vs condition wear

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/scheduler/index.ts:2467-2500` (weather only for override) vs `src/farmbench/engine/machinery-system.ts:370-378,454-456`; `postWorkOrderCosts` `scheduler/index.ts:2053-2130`.
- **Why it matters:** muddy non-forced work wears 2.5x in condition but books 1x weather wear in `repairs` cash; a frozen order can be advanced and cost-posted before the wear pass refuses it.
- **Exact fix:** resolve `workWeatherContext` once per progressed order and use it for cash and condition; skip cost posting for orders the wear pass will pause.
- **Positive regression:** muddy non-forced work posts the same multiplier in cash and condition; a frozen order posts no costs on the tick it pauses. **Negative regression:** dry work posts the old amount; forced work pays its uplift exactly once.

## MT-05 - Mud basis mismatch

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/machinery-system.ts:175-200`; `src/farmbench/engine/machinery.ts:229-232`; `src/farmbench/engine/soil.ts:402-410,464-474`.
- **Why it matters:** `waterMm/fieldCapacityMm >= 0.85` and PAW/WFPS saturation can disagree, so a blocked field may not be muddy for wear and a muddy field may be workable.
- **Exact fix:** derive the mud flag from WFPS (or the same `soilTrafficabilityReason`), or publish both metrics and document the bands.

## MT-06 - Inert machine half of the profit lens

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1052-1058` (lens), `:442-456` (`fieldLens` -> `fieldTransform`), `:277-281` (`patchFirstField`), `:771-772` (`SOUND`/`WORN`).
- **Why it matters:** the patch is applied to a `FieldState`, which has no `condition`/`resaleValueCents`, so only `compaction` moves NAV; the arm labels `firm`/`muddy` overstate what is priced, and nothing simulates a season.
- **Exact fix:** use a combined transform that sets field compaction and the first machine's condition/resale, and add a fixed-seed muddy-vs-patient driver arm with a signed NAV assertion.

## MT-07 - Spray trafficability default

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/work-windows.ts:189-200`.
- **Why it matters:** `assessWorkWindow(state, false)` still reports an open spray window because `sprayTrafficable` defaults to true separately.
- **Exact fix:** `const sprayTrafficable = resolvedOptions.sprayTrafficable ?? trafficable;` or remove the separate input.
- **Positive regression:** `assessWorkWindow(state, false)` closes spray, harvest and outdoor together. **Negative regression:** an explicit `sprayTrafficable: true` keeps today's behavior.

## MT-08 - Unpublished multipliers and attribution

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/machinery.ts:301-330` (persisted `mudWorkHours`, `weatherWearDeltaPct`) vs `src/farmbench/tools/registry/machinery.ts:655-848` (not published).
- **Why it matters:** the agent cannot see which pass was muddy or how much extra wear/fuel it paid.
- **Exact fix:** publish the persisted fields and the last applied `wearMultiplier`/`fuelUplift`/reason in the machine row and work-order result.
