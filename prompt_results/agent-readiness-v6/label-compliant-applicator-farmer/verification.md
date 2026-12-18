# Verification record

## Run parameters and policy

- **Audit mode:** source-only, current codebase at `/workspace/farmer-bench`.
- **Seed:** not drawn. No fixed-seed public-dispatcher probe was run; per operator instruction the probe was skipped and **runtime behavior was not re-probed**.
- **rulesetId:** `realism_v1` (single mode). **Opening scenario:** `standard`. **Horizon:** 365 days / 1,460 ticks.
- **Evidence classes used:** `source-verified` for all current findings and matrices; `committed-artifact` for the dated reference-year profitability figures; `historical` for prior-audit leads; `runtime-probed` for none.
- **Prohibited actions honored:** no `bun test` / test harness / CI check; no live model provider or LLM API; no subagent or nested helper agent; no modification of source, tests, catalogs, config or `lat.md/`; no report files written outside `prompt_results/agent-readiness-v6/label-compliant-applicator-farmer/`.

## What was actually verified

1. **Design intent** — read the focus `lat.md/` documents (`compliance-trade`, `precision-agronomy`, `crops`, `community-welfare`, `environmental-systems`, `scheduler`, `machinery-labor`, `finance`, `scoring`, `tool-catalog`, `tool-plumbing`, `validity-evidence`, `lat.md`, `provenance-integrity`), plus `README.md`, `CHANGELOG.md`, and the tool/registry/domain docs. **source-verified** (docs are the map, not proof of runtime).
2. **Registry and schema surface** — located the single registration of `spray_field` (order 15, `field_work`, M/A/E, `schemaWithExtraArgs`), `get_crop_protection_label` (1.97, `observe`, read-only), `get_field_status` (1.5), `get_drift_risk` (91, `community`), `scout_field` and `activate_work_order`; confirmed the declared argument keys in `src/farmbench/tools/input-schema-fallbacks.json#tools.spray_field` include the caller legal keys used by the findings. **source-verified**.
3. **Pure checker and label table** — read `application-constraints.ts` (`CROP_PROTECTION_LABELS`, `checkApplicationLabel`, `applicationViolationReasons`, `LABEL_VIOLATION_CODE`, `CROP_STAGE_LADDER`, `stageAllowed`, `DRIFT_MIN_WIND_MPH`, `bufferMet`, `reiUntilTickFromHours`, `applicationConditionsFromGeometry`, `carryoverPlantBackMet`, `resistanceFactorAfterSpray`) and confirmed all five catalog SKUs have labels. **source-verified**.
4. **Tool policy** — read `work-order-label-checks.ts` (`applySprayLabelChecks`, `checkZoneSprayBlocks`, `checkStandardSprayBlocks`, `BLOCKING_LABEL_REASONS`, `STRICT_BLOCKING_LABEL_REASONS`, `isBlockingLabelReason`, `strictLabelPolicy`) and confirmed the five-reason default blocking set, the strict additions, the priced violation mapping, and the strict-by-default branch. **source-verified**.
5. **Creation/activation parity** — traced `createSprayWorkOrder` (inventory, stage, changeover, zones, ticket, setup, blocks, label checks) and `activateOperationWorkOrder` (certification, specialty, PPE, legal re-check, REI override). **source-verified**.
6. **Consequences** — traced `applySprayWorkOrder`/`applySprayWorkOrderCore` (REI, plant-back, carryover, rates, seedbank, resistance, drift, stop breaches, ledger), `crop-interventions.ts#applySprayDriftComplaints`/`reiEntryOutcome`, `community.ts#recordDriftComplaint`/`driftComplaintRisk`/`sprayDriftDecision`, `weather.ts#driftDepositionFactor`, `crop-completion-harvest.ts` PHI handling. **source-verified**.
7. **Helper liveness** — grepped callers: `reiEntryBlocked`, `reiOverrideConsequence` have live callers in activation; `reiEntryOutcome` has none; `resistanceFactorAfterSpray`, `resistanceStampAfterPass`, `crossFieldResistanceUplift`, `sprayThresholdBlock`, `withRecordedSprayMode`, `sprayDriftDecision` have live production callers. **source-verified**.
8. **Current implementation notes** — confirmed L-01's config read is present and not re-reported; confirmed the still-open L-02 fallback/buffer behavior at `work-order-planning.ts#sprayLegalContextWithBuffer` and `work-order-label-checks.ts#checkZoneSprayBlocks`. **source-verified**.
9. **Committed artifact** — read the profitability figures cited in `lat.md/validity-evidence.md` for `docs/reference/scripted-year-baseline.json` (three unprofitable seeds). This is **committed-artifact** evidence, not re-executed, and it is not persona-specific.

## What was explicitly NOT verified

- No dispatcher call, tool invocation, handler execution, work-order completion, Night sweep or scoring run was performed. **No `runtime-probed` claims exist in this report.**
- No proof that any seed's label-lawyer strategy reaches terminal state cleanly, books a never-rejected pass, earns a profit, or beats a control. Technical support and economic viability are reported separately; economics is **not verifiable** from this audit.
- No test suite, check chain, golden/reference regeneration, schema regeneration or live model provider was used. Findings are source-derived; where arithmetic establishes an inconsistency (e.g. opposite drift bearings) that is a source-verified defect, not a runtime observation.
- No claim that the committed reference artifact still behaves identically today; it is dated evidence only.

## Consistency checks performed on the report

- Each stage document carries the same evidence-basis line and an evidence matrix with all eleven required columns.
- Findings are ranked Critical 0 / High 4 / Medium 3 / Low 2; each finding has an exact file/symbol fix and one positive plus one negative regression scenario.
- All stage verdicts are "partial" or "not verified"; none claims full functionality for a stage with an open finding.
- Overall verdict: **Partially functional** — technical support partial; economic viability not verifiable.

## Files written (only these)

- `README.md`, `01-orientation.md`, `02-label-table.md`, `03-gate-checks.md`, `04-zone-blocks.md`, `05-rejection-taxonomy.md`, `06-consequences.md`, `07-profit-and-repeatability.md`, `findings-and-fixes.md`, `verification.md` — all under `prompt_results/agent-readiness-v6/label-compliant-applicator-farmer/`.
