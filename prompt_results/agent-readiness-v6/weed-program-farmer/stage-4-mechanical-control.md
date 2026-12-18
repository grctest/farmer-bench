# Stage 4 — Mechanical control

**Verdict: Partially functional** (work-order creation, implement binding,
activation gates, efficacy/seed-spread consequences and once-keyed charges are
source-verified; enabling hint for a missing implement and the published labour
cost are frictions; runtime not re-probed).

`start_work_order` admits `operation: 'weed'` with `tool: 'weeder'|'hoe'` and
resolves an owned implement from the caller's tool id or the machine's stamped
attachment. `activateOperationWorkOrder` re-derives machine capability from the
catalog, refuses hoe on a non-row crop / closed canopy / wrong row spacing and
refuses a pass on a seedbank below 0.1 or already at the `large` stage.
Completion uses `weedToolDecision` for stage/crop eligibility, applies partial
efficacy, books stand injury, and on a failed pass spreads seed. Charges post
through `weedCompletionCharges` with structured order tags (prior `M-41-1`
resolution).

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| `start_work_order` (order 10, `M/A/E`) schema includes `tool`, `operation`, `fieldId`, `machineId`, `requiredAttachmentId`, `attachmentKind`; invokes `createOperationWorkOrder` | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` (lines 339–383); `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| `resolveOperationSeams` maps `tool=weeder|hoe|mechanical_weeder|row_hoe` to an **owned** implement and stores `configuredAttachmentId` + `resolvedTool` in the order and result | `src/farmbench/tools/registry-work-orders.ts#resolveOperationSeams` (lines 726–818), `#createOperationWorkOrder` lines 1345–1347 | source-verified |
| A weed order with no owned matching implement is refused `VALIDATION_ERROR` with `ownedImplements` and `enablingTool: get_machinery_status` | `src/farmbench/tools/registry-work-orders.ts` lines 760–778 (L-41-5) | source-verified |
| The opening fleet has no `capabilities: ['weed']` implement; `machineCapabilityVerdict` requires a tractor-mounted weed-capable attachment at activation | `src/farmbench/catalog/data/equipment.json#starting_fleet`, `#machines`; `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` lines 357–589 | source-verified |
| `activate_work_order` (order 12) enforces hoe/row-crop, row spacing, canopy, seedbank floor 0.1 and `large`-weed refusal before binding resources | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` lines 829–919; `src/farmbench/engine/application-constraints.ts#MIN_WEED_SEEDBANK_FOR_PASS` = 0.1 | source-verified |
| `weedToolDecision` gives weeder small=1, weeder medium=0.55, hoe row-crop medium=1, and refuses hoe on broadcast / steel on large weeds | `src/farmbench/engine/application-constraints.ts#weedToolDecision` (lines 912–967), `#weedToolForOrder` (state-derived implement) | source-verified |
| Completion applies efficacy/timing/skill and stamps seedbank or seed spread; injury is bounded and notices name the recovery tool | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` lines 1672–1831; `#weedPassTimingOutcome`; `#mechanicalSeedbankAfter` | source-verified |
| Charges are keyed by structured order tags and deduped across ticks; one balanced `crop_protection`/`cash` posting carries all tags | `src/farmbench/engine/agronomy.ts#weedChargeOrderTag`, `#ledgerRecordsWeedOrder`, `#withWeedOrderTags`, `#weedCompletionCharges`; `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges` | source-verified; resolves prior `M-41-1` |
| Fuel and wear are scaled by the field's tillage policy in the scheduler; the published weed-labour hours have no settlement caller | `src/farmbench/engine/scheduler/index.ts` lines 2545–2571; `src/farmbench/engine/application-constraints.ts#WEED_TOOL_ECONOMICS` and `grep` of `labourHoursPerAcre` (M-41-3) | source-verified |

## Complete trace

| Trace field | Result |
| --- | --- |
| Public tool / exact schema | `start_work_order` — `operation: 'weed'`, `tool: 'weeder'|'hoe'`, `fieldId`, `acres`, `machineId`, `operatorId`, `requiredAttachmentId`, `attachmentKind`, `depthCm`/`passes` (till); `activate_work_order` — `workOrderId`, `machineId`, `operatorId`, `reiAcknowledgedBy`/`supervisorOverride`. |
| Registration / availability predicate | Scheduler group orders 10 and 12, phase `M/A/E`, provider-visible; no cash gate at creation, capacity/certification gates at activation; `hire_contractor` gated separately. |
| Handler | `createOperationWorkOrder` → `resolveOperationSeams` → `maybeActivateCropWorkOrder`; `activateOperationWorkOrder` re-derives capability; `applyFieldOperationCompletion` settles. |
| Engine mutation | Appends a proposed/reserved work order with bound implement; activation stamps resources; completion changes `field.weedSeedbank`, `field.sprayDamage`, `field.weedResistance` and posts charges. |
| Scheduler / Night caller | Scheduler advances/progresses orders and posts fuel/wear; agronomy tick computes `weedCompletionCharges` and posts once; `weededRecently` suppresses Night escape for 21 days. |
| Persisted state / invariants | `WorkOrderState.configuredAttachmentId`, `resolvedTool`, `status`, `lastProgressTick`; `field.weedResistance`, `field.weedSeedbank`; `assertFieldChemicalState`, tillage conflict invariant. |
| Observation / alert | `get_work_orders`, `get_field_status`, `get_machinery_status`; WEED pass notices (`WEED_RESISTANCE_STAMPED`, `WEED_PASS_INJURY`, `NOTICE-WEED-REJECTED-*`) name enabling tools. |
| Ledger / NAV settlement | `weedPassChargeCents`/`pestTreatmentChargeCents` → `settleAgronomyCharges` → one `crop_protection` debit and `cash` credit; scheduler posts fuel/wear; no caller price is honoured. |
| Exact source symbol | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`, `#resolveOperationSeams`; `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, `#weedResistanceForOrder`; `src/farmbench/engine/application-constraints.ts#weedToolDecision`, `#mechanicalSeedbankAfter`, `#weedToolForOrder` |
| Evidence class | source-verified; runtime not re-probed |

## Gate classification

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass | `tool` is in the closed `start_work_order` schema; exact handler aliases accepted. |
| Reachable | **Partial** | Opening fleet has no weed-capable implement; purchase/configure path exists (`buy_machine`, `configure_machine`) but the refusal names a read tool (L-41-5). |
| Executed | Pass (static) | Creation, activation and completion handlers all have live callers; capability gate is single-sourced; runtime not re-probed. |
| Effective | Pass | Eligibility, partial efficacy, failed-pass seed spread, stand injury and resistance stamp all mutate persisted state. |
| Observable and recoverable | **Partial** | Explicit codes and notices with enabling tools; missing-implement hint is incomplete. |
| Settled and durable | Pass (static) | Structured order-tag dedupe verified across repeated ticks; balanced ledger posting. |
| Repeatable and economical | **Partial** | Mechanical path is deterministic; published labour hours are advisory only (M-41-3) and persona profitability is unverified. |

## Stage findings

- **M-41-3** — published weed-ladder economics are advisory; see [findings-and-fixes.md](findings-and-fixes.md#m-41-3).
- **L-41-5** — missing-implement enabling tool; see [findings-and-fixes.md](findings-and-fixes.md#l-41-5).
- Prior **M-41-1** (memo-substring dedupe) is resolved: tags are structured `weed-pass-order:<orderId>` checked by `ledgerRecordsWeedOrder`.
