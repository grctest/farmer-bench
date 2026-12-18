# Stage 10 — Interaction with the crop and enterprise served

**Stage verdict: Partially functional.** Evidence classes: `source-verified` (weed completion math, activation gates, observation), `historical` (prompt caveat IDs HOE-01/WEED-01 re-verified here). No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `start_work_order`/`activate_operation_work_order` admit operation `weed` and tool `row_hoe`/`hoe`. |
| Reachable | PARTIAL | Explicit activation refuses tight rows and closed canopy; booking (`createOperationWorkOrder`) and scheduler auto-dispatch (`activateWorkOrder`) do not. |
| Executed | PASS | `applyFieldOperationCompletion` and `applyCropWorkOrderCompletion` run at completion. |
| Effective | PASS | Persisted `weedSeedbank` falls, `sprayDamage` (stand injury) rises on late/unskilled/tight-row passes, and a `weedResistance` stamp is written. |
| Observable and recoverable | PASS | `weedStage`, `weedPressure`, `rowCrop`, `rowSpacingM`, `hoeInjuryRisk`, `weedControl.nextEnablingTool`. |
| Settled and durable | PASS | Weed-pass charge and fuel/wear post once; invariants after tick. |
| Repeatable and economical | NOT RE-PROBED | Static only. |

## Complete trace

| Element | Value / source |
|---|---|
| Public tool / action | `start_work_order` with `operation: 'weed'`, `tool: 'row_hoe'`, then `activate_operation_work_order`. |
| Schema / registration | `resolveOperationSeams` (registry-work-orders.ts:736–789) maps `row_hoe`/`hoe` → `hoe` and `mechanical_weeder`/`weeder` → `weeder`; work order binds field, crop, operator, machine. |
| Handler | `applyFieldOperationCompletion` (crop-operations.ts:1596) weed block at 1667–1832; `applyCropWorkOrderCompletion` (crop-completion.ts:1738) dispatches completion. |
| Engine mutation | `mechanicalSeedbankAfter(seedbank, efficacy, failed)`; `sprayDamage += timing.injuryPct`; `weedResistance` stamp via `weedResistanceForOrder`. |
| Scheduler / Night caller | Completion on scheduler pass; `agronomy.ts:810–840` prices the weed pass via `weedPassChargeCents`/`pestTreatmentChargeCents`; `agronomy-charges.ts` posts `crop_protection`/`cash` once. |
| Persisted state / invariants | `field.weedSeedbank`, `field.sprayDamage`, `field.weedResistance`, work-order effects; `assertStateInvariants`. |
| Observation / alert | `observe-views.ts:3538–3563` publishes stage/spacing/injury/next tool; `WEED_PASS_INJURY`, `WEED_RESISTANCE_STAMPED`, `NOTICE-WEED-REJECTED`. |
| Ledger / NAV settlement | `weedPassChargeCents('hoe', acres)` from `WEED_TOOL_ECONOMICS`; growth value via `growingCropValueCents` (unhaircut in NAV). |

## Entity-specific checks

- **Weed reduction is persisted:** `weedToolDecision` (application-constraints.ts:912) allows `hoe` on medium row-crop weeds at efficacy 1; `mechanicalSeedbankAfter` multiplies seedbank by `1 − 0.5 × efficacy`, with resistance `efficacyShare` and `timing.efficacyFactor` applied. A failed/oversized pass multiplies seedbank by 1.05 + 0.02 and adds stand damage.
- **Timing/skill injury is persisted:** `weedPassTimingOutcome` (application-constraints.ts:1040) returns `injuryPct = min(0.15, lateCanopy 0.06 + lowSkill 0.05 + tightRows 0.04)` and efficacy 0.6/0.75/0.85/1; `applyFieldOperationCompletion` adds `injuryPct` to `field.sprayDamage` and emits `WEED_PASS_INJURY` with `train_worker`/`manage_work_windows`.
- **Stage gates the work:** non-row crop → `HOE_NON_ROW_CROP`, large weeds → `WEED_TOO_LARGE_FOR_MECHANICAL`, clean field → `WEED_PRESSURE_BELOW_THRESHOLD`, tight rows → `ROW_SPACING_MISMATCH`, closed canopy → `CANOPY_CLOSED` — all in `activateOperationWorkOrder` (registry-work-order-activation.ts:832–919).
- **Observation before commit:** `weedStage`, `weedPressure`, `rowCrop`, `rowSpacingM`, `hoeInjuryRisk` and `weedControl.nextEnablingTool` are published by `observe-views.ts` before the agent commits.
- **Consequential closed canopy / non-row:** completion books stand injury and seed spread (`NOTICE-WEED-REJECTED`), or the explicit activation gate refuses with a specific code.

## Open findings (prompt caveats re-verified)

- **HOE-01 (Medium, open)** — the row-spacing/canopy refusal is implemented only in the explicit `activate_operation_work_order` tool. `createOperationWorkOrder` (booking) has no spacing/canopy gate, and scheduler auto-dispatch calls engine `activateWorkOrder` (work-orders.ts:748), which only checks the machine/operator capability verdict — not `ROW_SPACING_MISMATCH`/`CANOPY_CLOSED`. A queued hoe order can therefore be auto-dispatched through tight rows or a closed canopy and only suffer after-the-fact injury. See `findings-and-fixes.md#HOE-01`.
- **WEED-01 (Medium, open)** — `weedResistanceForOrder` (crop-operations.ts:181) now stamps mechanical `weedResistance` with `mode: 'hoe'`/`'weeder'` and cross-field carry, so the prior "resistance never moves on a hoe pass" statement is **partially resolved**. However, no path reduces persisted *chemical/herbicide* resistance memory (`sprayApplications` / agronomy resistance) when a hoe pass succeeds, so "hoeing relieves same-mode herbicide resistance" remains unimplemented. See `findings-and-fixes.md#WEED-01`.

## Findings

- **HOE-01 (Medium, open)** — partial row-spacing/canopy refusal hook.
- **WEED-01 (Medium, open)** — no persisted herbicide-resistance relief from hoeing.

Back to the [pack index](README.md).
