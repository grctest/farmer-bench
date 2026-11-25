# Stage 3 — Mode rotation

## Stage verdict

Partially functional. Mode recording, same-mode streaks, rotation resets and the resistance gate are implemented and have live callers; the resistance gate remains count-based and no fixed-seed sequence was executed (source-verified; runtime not re-probed).

## Scope

Trace `spray_field` plus activation across sequential passes; verify mode-of-action recording, same-mode streaks, rotation resets, under-dose/tank-mix increments, the resistance gate and completed-order truth.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `spray_field` in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `start_work_order`/`activate_work_order` in `src/farmbench/tools/registry/scheduler.ts`. | source-verified |
| Provider schema / fallback / aliases | `bufferM`, `tankMixIds`, `expiredStockOverride`, nozzle/pressure/boom keys present in tool description and fallback keys at `src/farmbench/tools/input-schema-fallbacks.ts`. | source-verified |
| Dispatcher validation | `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool`. | source-verified |
| Handler | `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`; `src/farmbench/tools/registry/field-work-resistance.ts#withRecordedSprayMode`; activation in `src/farmbench/tools/registry-work-order-activation.ts`. | source-verified |
| Engine mutation | `src/farmbench/engine/agronomy.ts#fieldMoaResistance` (streak-based); `#sprayModeOfAction`; `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray`; callers in `pests.ts` and `spatial-nutrients-spray-health.ts`. | source-verified |
| Scheduler / Night caller | Work-order completion in `src/farmbench/engine/scheduler/work-orders.ts` and `crop-completion.ts`. | source-verified |
| Persisted state / invariants | `field.moaResistance`/completed spray orders; `state.workOrders` status; `assertStateInvariants`. | source-verified |
| Observation | `buildObservation` publishes scouting/resistance context; `get_scouting_history`. | source-verified |
| Ledger / NAV / scoring | Chemistry cost posts through work-order completion (`src/farmbench/engine/agronomy.ts#weedCompletionCharges`, called at `agronomy.ts:1272`). | source-verified |

## Positive path

`createSprayWorkOrder` binds product and operator; `withRecordedSprayMode` records mode of action; alternating modes reset the streak via `fieldMoaResistance`, keeping the gate below refusal; completed orders feed `resistanceFactorAfterSpray`.

## Negative / guard path

A fresh sub-threshold scouting report or extreme same-mode resistance refuses booking; under-rate and tank mixes increment resistance; a proposed order without machine/operator stays unactivated and does not mutate resistance.

## Citations

`src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`; `src/farmbench/tools/registry/field-work-resistance.ts#withRecordedSprayMode`; `src/farmbench/engine/agronomy.ts#fieldMoaResistance` (:231), `#sprayModeOfAction` (:214); `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray`.

## Stage findings

No new stage-specific defect confirmed; earlier schema gaps (`bufferM`) are closed in current source (source-verified). Runtime sequencing of a multi-pass rotation is not verifiable without a probe.
