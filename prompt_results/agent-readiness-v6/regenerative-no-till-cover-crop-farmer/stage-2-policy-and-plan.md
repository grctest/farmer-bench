# Stage 2 — Policy and plan

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `set_tillage_system`, `record_crop_plan`, `get_field_budget` resolve once in field-work. | src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries | source-verified | Pass |
| Reachable | Policy set on a real field; plan records require a field id and crop. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | `recordCropPlan` persists the plan; `TILLAGE_POLICIES` defines no-till/reduced-tillage multipliers. | src/farmbench/engine/crop-plan.ts#recordCropPlan; src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES | source-verified | Pass |
| Effective | `cropPlanBudget` is explicitly `assumptionOnly: true`; realized-cost variance uses `cropPlanLedgerVariance` (F22-01). | src/farmbench/engine/crop-plan.ts#cropPlanLedgerVariance | source-verified | Partial |
| Observable / recoverable | `get_field_budget` returns plan, budget and `ledgerVariance`; no-till refusal reason is published by `tillageConflictReason`. | src/farmbench/engine/tillage-policy.ts#tillageConflictReason | source-verified | Pass |
| Settled / durable | Plans and field policy persist; invariants validate field seams. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Plan can be re-recorded; variance accuracy is defective and economics unverified. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Partially functional: policy persistence and no-till enforcement are sound, but the realized-cost basis of the budget variance is a memo substring heuristic.

## Findings touching this stage

- **F22-01 (Medium):** `cropPlanLedgerVariance` matches `posting.memo.includes(plan.fieldId)`.

See [findings-and-fixes.md](findings-and-fixes.md).
