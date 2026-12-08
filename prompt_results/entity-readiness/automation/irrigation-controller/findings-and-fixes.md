# Findings and fixes - irrigation controller

No runtime probe was run. Enhancement pass: re-derived from current source; no finding invalidated.

| ID | Severity | One line |
|---|---|---|
| IR-F01 | Medium (confirmed, incomplete) | The timer proposes an irrigate order but auto-activation is opt-in and needs an operator; when it is on, the order binds the controller as its machine and is then paused every tick |
| IR-F02 | Low | Timer can create an order when backup power is insufficient (only activation checks backup) |
| IR-F03 | Low | Threshold is a soil-moisture percentage; prompt label is ambiguous |
| IR-F04 | Low | Prompt's "test-only callers" suspicion refuted (no fix) |
| NEW-01 | High | Auto-activated timer orders bind the automation asset id as `machineId`; the scheduler pauses them as "assigned machine unavailable" and resume keeps the bad binding |
| NEW-02 | Low | The tuning effect ignores the rule's field scope and tunes every tracked pivot |

## IR-F01 - Activation seam (Medium)

- Where: `src/farmbench/engine/automation.ts` irrigation branch; `src/farmbench/engine/run-config.ts#autoActivateIrrigationEnabled`.
- Re-verified: `autoActivateIrrigationEnabled` returns true only for an explicit config flag (`run-config.ts:338-342`); activation additionally requires a controller, `powerAvailable`, `automationLoadWithinBackup` and `freeQualifiedIrrigationOperator` (`automation.ts:646-660`) (source-verified).
- Correction (scope): the finding is right about the default, but incomplete - with the flag on, the activation is worse than a no-op. See NEW-01: the order binds `controller.id` (an `AUTO-ASSET-<n>` id, `automation-assets.ts:184`) as its machine, which the dispatcher treats as an unavailable machine (`scheduler/index.ts:927-964`).
- Fix: default-on for controller runs, or make the observation state the proposed order id and the `activate_work_order` step conspicuously.
- Improved fix: do NOT simply default the flag on - that would manufacture stuck orders (NEW-01). Either bind a real pivot/irrigation machine when auto-activating, or keep the order `proposed` and surface `orderId` plus `activate_work_order` (with `machine_id` and `operator`) in the observation. Only then consider defaulting the flag on.
- Positive regression: controller + power + operator -> an order that is either `proposed` with a visible activation hint, or `active` on a real machine that progresses to completion and applies mm.
- Negative regression: above threshold -> no order; without an operator it stays proposed with the activation hint.

## IR-F02 - Power parity (Low)

- Where: irrigation branch order creation.
- Re-verified: order creation is guarded only by `powerAvailable` (`automation.ts:580-606`); `automationLoadWithinBackup` is consulted only for auto-activation (`automation.ts:646-650`) (source-verified).
- Fix: add `automationLoadWithinBackup` before creating the order.
- Regression check: the fix touches only the outage-with-insufficient-backup case; grid-up nights are unchanged because `automationLoadWithinBackup` returns true when `power.gridUp` (`automation-assets.ts:289-293`). No collision with IR-F01.
- Positive regression: outage + small generator -> no new order.
- Negative regression: adequate power -> order as today.

## IR-F03 - Threshold semantics (Low)

- Where: `automation.ts` moisture computation.
- Re-verified: `moisturePct = (1 - waterStress(field.soil)) * 100` (`automation.ts:544`) and `waterStress` is `1 - (waterMm - wiltingPoint)/(fieldCapacity - wiltingPoint)` clamped 0..1 (`soil.ts:667-674`), i.e. a percentage of available soil water; `triggerPct ?? 40` is the minimum before an order is proposed (source-verified).
- Fix: document that `triggerPct` is a minimum soil-moisture percentage.
- Positive regression: dry soil below 40% triggers.
- Negative regression: wet soil above 40% does not.

## IR-F04 - Observation callers (Low, note)

- Where: `src/farmbench/tools/registry/operations.ts`, `src/farmbench/engine/observe-views.ts`.
- Re-verified: the observation helpers have live callers (`operations.ts:768-769`, `observe-views.ts:3431`); the "test-only" suspicion is refuted (source-verified).
- Fix: none.

## New findings (enhancement pass)

## NEW-01 - Auto-activated timer orders bind the automation asset as the machine and are paused forever (High)

- Evidence class: source-verified.
- Where: `automation.ts:654-660` calls `activateWorkOrder(reserveWorkOrder(order, controller.id, operatorId), clock.ticks)`. `controller.id` is the automation asset id (`automation-assets.ts:183-190`, `AUTO-ASSET-<n>`), while the scheduler resolves `order.machineId` against `state.machinery.machines` (`scheduler/index.ts:927-928`); an unknown machine pauses the order as `assigned machine unavailable` (`scheduler/index.ts:947-964`). `resumeWorkOrder` keeps `machineId` (`scheduler/work-orders.ts:806-831`), and pause of kind `operator` keeps both bindings (`scheduler/work-orders.ts:780-799`).
- Why it matters: the one path advertised as automatic irrigation cannot deliver water - it produces an active order that is paused on the next scheduler pass, and the agent's natural recovery (`resume_work_order`) re-activates the same invalid binding, so the order loops or blocks capacity until cancelled. The stage-03 "Fully functional" verdict and the stage-04 positive regression ("active irrigate order that applies mm") are contradicted. High: advertised capability dead plus a stuck order.
- Fix: when auto-activating, resolve a real irrigation machine (the pivot or the same machine `activate_work_order` would accept) for `machineId` and reserve that; or leave the order proposed and expose `orderId`/`activate_work_order`. Add a scheduler-side invariant that an active order's `machineId` exists in `state.machinery.machines`.
- Positive regression: auto-activation on a pivot field yields an order whose `machineId` is a real machine; it progresses to completion and the field's `waterMm` rises.
- Negative regression: no pivot machine available -> order stays `proposed` with an activation hint (no stuck active order); a manually activated order behaves exactly as today.

## NEW-02 - The rule's field scope is ignored by the tuning effect (Low)

- Evidence class: source-verified.
- Where: `executeAutomationAsset` passes only `asset.linkedId` to `applyAutomationEffect` (`automation.ts:194-199`); `autoIrrigationTuning` tunes every field with a tracked pivot when `linkedId` is undefined (`automation-effects.ts:372-395`). The `irrigation_timer` rule's `fieldId` is used only to pick the asset (`automation.ts:511-517`) and to propose the order; `buyAutomationAsset` does not require a link for this asset (`automation-assets.ts:146-190`).
- Why it matters: an agent that sets a field-scoped timer rule on an unlinked controller expects that field to be managed, but one controller tunes every pivot on the farm - and the tuning runs even when the rule's field is missing (the field check is after the asset execution, `automation.ts:518-541`). Caller-specified scope is silently ignored; Low because the effect is beneficial and capped at 100.
- Fix: pass `asset.linkedId ?? rule.fieldId` into the effect, or require `linkedId` at purchase; only tune when the rule's field resolved.
- Positive regression: a rule scoped to F1 changes only F1's `pivotUniformityPct`; F2 is unchanged.
- Negative regression: a linked controller behaves as today; no tracked pivot still returns `AUTOMATION_NO_PIVOT`.

## Enhancement pass summary

| ID | Original severity | Disposition | Enhanced severity |
|---|---|---|---|
| IR-F01 | Medium | Confirmed, scope corrected (fix retargeted) | Medium |
| IR-F02 | Low | Confirmed | Low |
| IR-F03 | Low | Confirmed | Low |
| IR-F04 | Low (note) | Confirmed (refutation re-verified) | Low |
| NEW-01 | - | New | High |
| NEW-02 | - | New | Low |

Counts: confirmed 3 / corrected 1 / invalidated 0 / new 2. No runtime probe was authorised; all claims are source-verified.
