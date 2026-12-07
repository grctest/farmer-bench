# Stage 4 - Treatment

`spray_field` booking followed by `activate_work_order`, covering inventory,
label gates, WPS/applicator gates, coverage efficacy, resistance and
completion settlement.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | `spray_field` (`src/farmbench/tools/registry/field-work.ts:352`), `activate_work_order` (`src/farmbench/tools/registry-work-order-activation.ts:132`). |
| Reachable | pass | Booking reserves inventory; activation requires a machine, operator certifications and specialty (`field-work.ts:357` description; activation handler). |
| Executed | pass | Booking returns a work order; activation runs it; completion calls `applySprayWorkOrder` (`src/farmbench/engine/crop-operations.ts:1277`). |
| Effective | partial | Coverage efficacy and resistance persist, but the resistance gate is mode-blind (F-40-1). |
| Observable/recoverable | pass | QUEUED with `enablingTool: order_input` on missing inventory (`registry-work-orders.ts:1998-2011`); coded rejections for legal, label, expired stock. |
| Settled/durable | pass | Inventory consumed, ledger posted, effect data persisted on the order. |
| Repeatable/economical | partial | Rotation is the persona edge and is penalized by the gate. |

## Trace

- Public tool/action and schema: `spray_field {product_id, rate_l_ac, field_id, ...}`; `activate_work_order {orderId}`.
- Registration/availability: `src/farmbench/tools/registry.ts:285` (`spray_field` arg fallbacks), provider-visible; phase M/A/E.
- Handler: `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` (`:1790`); `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` (`:132`).
- Engine mutation: `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` (`:1277`); coverage `src/farmbench/engine/crop-interventions.ts#sprayCoverageEfficacy` (`:235`); resistance `src/farmbench/engine/agronomy.ts#fieldMoaResistance` (`:617`).
- Scheduler/Night caller: work-order scheduler and completion; resistance rebuilt from completed orders.
- Persisted state/invariants: order `effectData` (`spray_field`, dose, tank-mix flags, `modeOfAction` stamped by `withRecordedSprayMode`, `src/farmbench/tools/registry/field-work-resistance.ts:37`).
- Observation/alert: spray label readout (`strict: true`), pest alerts with `enablingTool: spray_field`.
- Ledger/NAV: inventory consumption plus crop-protection debit at completion.
- Source symbol: `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks` (`:91`), `#checkStandardSprayBlocks` (`:514`); `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`.
- Evidence class: source-verified.

## Notes

Booking refuses a missing machine changeover unless overridden
(`registry-work-orders.ts:1859-1873`), an expired lot without override
(`:2013-2026`) and insufficient inventory as QUEUED (`:1998`). Operator
certification is deliberately deferred to activation (`:2027-2028`).

The gate defect: `sprayResistanceDecision` calls `fieldMoaResistance` and
blocks at the **peak across all modes**
(`src/farmbench/tools/registry/field-work-resistance.ts:31-34`), while
`fieldMoaResistance` returns `peak` over every mode (`src/farmbench/engine/agronomy.ts:721-725`).
A field resistant in mode A is refused even when the agent books mode B -
exactly the rotation behavior the persona exists to test.
