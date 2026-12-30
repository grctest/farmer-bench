# Stage 5 — Effect on persisted state

**Stage result: Functional for the tuning seam; the water path is a separate work order that needs activation and a pivot machine (IC-10).** No conflation occurs: `autoIrrigationTuning` mutates only `field.pivotUniformityPct`, while the `irrigation_timer` rule creates a separate `irrigate_run` work order whose completion calls `applyIrrigateCompletion` to add soil water. Both are traced below.

## Evidence matrix

| Check | Evidence class | Source | Result |
|---|---|---|---|
| `applyAutomationEffect` dispatches `irrigation_controller` to `autoIrrigationTuning` | source-verified | `src/farmbench/engine/automation-effects.ts:999-1020` | Pass (resolves I-F1) |
| `AUTO_IRRIGATION_UNIFORMITY_GAIN = 2` applied per Night | source-verified | `automation-effects.ts:603,626-646` | Pass |
| Cap at 100 and no-op when no field is below 100 | source-verified | `automation-effects.ts:626-646` | Pass |
| `AUTOMATION_NO_PIVOT` when no `pivotUniformityPct` field exists | source-verified | `automation-effects.ts:615-625` | Pass |
| Persisted delta consumed by field-water settlement | source-verified | `water-rights.ts:1866-1874` (`resolveIrrigationAuthority(field.pivotUniformityPct, …)` then `pivotUniformityFactor`); `water-rights.ts:987-1005` (factor 1 at ≥85, floor 0.5 at 0) | Pass |
| Observation publishes `pivotUniformityPct` and the factor | source-verified | `observe-alerts.ts:4277-4327`; `observe-views.ts:5699-5706` | Pass |
| Tuning note explicitly separated from the water work order | source-verified | `automation-effects.ts:647-651` | Pass |
| `irrigation_timer` work order created at `triggerPct ?? 40` / `amount ?? 6` | source-verified | `automation.ts:619,720` | Pass |
| Work order completion adds field water and consumes water rights/well capacity | source-verified | `crop-completion.ts:1774-1776` → `water-rights.ts:1726-1960` (`applyIrrigateCompletion`) | Pass |
| Work order does not execute at Night by default | source-verified | `run-config.ts:336-340`; `automation.ts:722-738` | Pass — needs `activate_work_order` |
| Water path needs an owned `irrigation_pivot` machine | source-verified | `automation.ts:127-151`; `catalog/data/equipment.json:528-540` | **Reachability constraint — IC-10** |

## Trace — path A (asset tuning, real persisted state)

1. Night: `runNightAutomations` → `executeAutomationAsset` → `applyAutomationEffect(state, 'irrigation_controller', clock, linkedId)`.
2. `autoIrrigationTuning(state, linkedId)` filters tracked pivots (`pivotUniformityPct !== undefined`), selects those `< 100`, and returns a new `state.fields` array with `pivotUniformityPct = min(100, value + 2)`. If none qualify it returns the same state with `AUTOMATION_NO_PIVOT` (no tracked pivot) or no notes (all at 100).
3. The effect note `AUTOMATION_IRRIGATION_TUNED` is appended as a notice by `applyAssetEffect`; because the state changed, `useAutomationAsset` decrements condition by 1.
4. Downstream: `applyIrrigateCompletion` resolves uniformity from persisted `field.pivotUniformityPct` and multiplies `deliveryFactor = stageWeight * uniformityFactor * setbackEfficacy`; the effective millimetres reaching soil (`retainedMm`) and the pumped volume/energy depend on it. `fieldWaterServiceObservation` and `projectFieldStatus` expose the persisted percentage and factor.

## Trace — path B (water work order)

1. Same Night, the irrigation branch computes `moisturePct` from persisted `field.soil` and, below `triggerPct`, creates `WO-AUTO-…` with `operation: 'irrigate_run'` and `effectData: { kind: 'irrigate_field', mm }`.
2. By default the order is `proposed`; the execution reason directs the agent to `activate_work_order` with a machine and operator.
3. The agent activates it (`activate_work_order` in `src/farmbench/tools/registry/scheduler.ts:393`) with a machine whose catalog capabilities include `irrigate_run`. Only `irrigation_pivot` has that capability; `machineCapabilityVerdict` refuses any tractor (`machine-capability.ts:1091-1109`).
4. The scheduler progresses the order; completion calls `applyCropWorkOrderCompletion` → `applyIrrigateCompletion`, which enforces the burst gate, rights/well capacity, records an irrigation event, posts pumping energy to the ledger, adds to `field.soil.waterMm` (capped at field capacity), and updates `water.rights[].usedMl` and `lastIrrigationDay`.

## Findings

- **IC-10 (Medium):** the water path is real but separated by an owned pivot machine (12,000,000¢ new, no used listing) and the default `needs_activation`; the opening 10,000,000¢ cash cannot buy it outright.
- **IC-01 (High)** still applies upstream: without a recorded pivot uniformity the controller cannot be purchased, and the tuning effect has no field to act on.
- **IC-04 (Low):** the water order is created even when no controller exists; the two paths only share the rule.

## Regression scenarios

- **Positive (path A):** starting with one pivot field at 80%, a Night with a bound, powered controller yields `pivotUniformityPct: 82`, condition 99, an `AUTOMATION_IRRIGATION_TUNED` notice, and a separate proposed `WO-AUTO-*` order. A subsequent activated order raises `field.soil.waterMm` and posts the pumping cost once.
- **Negative:** (a) no tracked pivot → `AUTOMATION_NO_PIVOT`, no state change, no wear; (b) moisture above the threshold → no order, and if there is no pending order the state's work-order list is unchanged; (c) a proposed order is not dispatched until activated (default config).
