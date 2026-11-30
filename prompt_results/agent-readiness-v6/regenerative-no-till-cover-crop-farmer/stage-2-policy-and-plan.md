# Stage 2 — Policy and plan

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | `cropPlanBudget` is explicitly `assumptionOnly: true`; realized-cost variance uses the defective `cropPlanLedgerVariance` (F22-01). | src/farmbench/engine/crop-plan.ts#cropPlanLedgerVariance | source-verified | Partial |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `set_tillage_system`, `record_crop_plan`, `get_field_budget`.
- **Registration and availability predicate** — Field-work registry; policy set on a real field; plan needs field id and crop.
- **Handler** — `recordCropPlan` persists plan; `TILLAGE_POLICIES` defines no-till/reduced multipliers.
- **Engine mutation / Night caller** — Plans/policy persisted synchronously.
- **Persisted state and invariants** — Field seams validated at commit.
- **Observation/alert** — `get_field_budget` returns plan, budget and `ledgerVariance`; `tillageConflictReason` explains refusal.
- **Ledger/NAV settlement** — No direct posting in this stage.
- **Exact source symbol / evidence class** — engine/crop-plan.ts, engine/tillage-policy.ts, registry/field-work.ts#fieldWorkToolEntries — source-verified

## Stage verdict

Partially functional: policy persistence and no-till enforcement sound, but the realized-cost basis of the variance is a memo substring heuristic.

## Findings touching this stage

- **F22-01 (Medium):** `cropPlanLedgerVariance` matches `posting.memo.includes(plan.fieldId)`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`. Historical stage analysis above is retained; no runtime probe was run.
