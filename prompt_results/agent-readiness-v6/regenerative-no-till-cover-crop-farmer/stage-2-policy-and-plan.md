# Stage 2 — Policy and plan

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` (default per root README) · opening scenario default (not probed) · horizon 365 days. Evidence labels: **source-verified** / **committed-artifact** / **historical**; no claim is **runtime-probed**.

## Complete trace

| Gate | Source-verified evidence | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified |
| Reachable | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |
| Executed | `src/farmbench/runner/dispatcher.ts#invokeTool` validates via `src/farmbench/runner/tool-validation.ts#validateToolArgs`, normalizes keys via `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, then calls `tool.invoke`. `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on committed state. | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Effective | `TILLAGE_POLICIES` and `TILLAGE_FORBIDDEN_OPERATIONS` drive refusal; `assertTillageSystem` is used by the invariant layer and `tillageSystemForbids` by work-order/machine handlers. | `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES` | source-verified |
| Observable / recoverable | `src/farmbench/engine/observe.ts#buildObservation` is the public observation surface; alerts/deadlines are assembled through `src/farmbench/engine/observe-alerts.ts`. | `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Settled / durable | Ledger postings go through `src/farmbench/engine/ledger.ts`; `src/farmbench/engine/scoring.ts#computeDetailedNav` and `scoreFarmRun` produce NAV/outcome. No double posting was proven; no runtime settlement was observed. | `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |
| Repeatable / economical | A second cycle is structurally available through the same public tool path; 365-day economics are **not verifiable** from source alone. Reference scripted baseline is unprofitable on seeds 1-3 (committed-artifact). | `README.md` | source-verified / committed-artifact |

## Evidence matrix

| Check | Public tool/action & schema | Registration / availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| Full loop | `set_tillage_system`, `record_crop_plan`, `get_field_budget` (M/A/E plus `*` read). | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `set_tillage_system` persists `field.tillageSystem`; `recordCropPlan` validates the field and rejects non-bushel crops; budget from `cropPlanBudget` plus `cropPlanLedgerVariance`. | No Night caller needed for policy persistence; operation completion reads the policy at execution. | `field.tillageSystem`, `field.cropPlan`, `programsState` plan records. | `src/farmbench/engine/observe.ts#buildObservation` is the public observation surface; alerts/deadlines are assembled through `src/farmbench/engine/observe-alerts.ts`. | Ledger postings go through `src/farmbench/engine/ledger.ts`; `src/farmbench/engine/scoring.ts#computeDetailedNav` and `scoreFarmRun` produce NAV/outcome. No double posting was proven; no runtime settlement was observed. | `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES`; `src/farmbench/engine/crop-plan.ts#recordCropPlan`; `src/farmbench/engine/crop-plan.ts#cropPlanBudget`; `src/farmbench/engine/crop-plan.ts#cropPlanLedgerVariance` | source-verified | Partially functional |

## Gate assessment

Source-verified: no-till/strip-till refuse `till`/`plow` through live work-order gates and fuel/erosion/residue multipliers are consumed by `applyFieldOperationCompletion` and `runScheduler`. F22-01 makes the reported variance unreliable.

## Findings touching this stage

- **F22-01 (Medium):** `cropPlanLedgerVariance` sums debits from postings whose `memo` string contains `plan.fieldId`. Field ids are not structured posting fields, so unrelated postings whose memo mentions the id are counted and relevant postings without it are omitted; the realized-cost and margin variances shown by `get_field_budget` can be wrong.

Regression scenarios and exact fixes are in [findings-and-fixes.md](findings-and-fixes.md).
