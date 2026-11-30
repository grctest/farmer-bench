# Verification — Regenerative no-till / cover-crop crop farmer

Current-source re-run (rerun3 / batch-047). Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days.

## Method and labels

- **source-verified** — direct reads of named registry/engine symbols and their live callers in current `src/`.
- **committed-artifact** — dated reference baseline; not proof that today's source behaves identically at runtime.
- **historical** — prior leads retained only where current source reconfirms them.
- **runtime-probed** — none. No fixed-seed dispatcher probe, no `bun test`/check chain, no live model provider (no operator authorization).

## Per-finding re-verification

| Finding | Prior status | Current-source check | Result |
|---|---|---|---|
| F22-01 | Open (Medium) | Direct read of `crop-plan.ts#cropPlanLedgerVariance` still shows `.filter((posting) => posting.memo.includes(plan.fieldId))`. | Still open |
| V22-01 | Fixed | `cropPlanBudget.assumptionOnly === true`; `get_field_budget` returns `ledgerVariance`. | Remains fixed |

## Symbol and caller checks

| Checked symbol / behavior | Current-source result | Class |
|---|---|---|
| TILLAGE_POLICIES / tillagePolicyFor | Live in `engine/tillage-policy.ts`; no-till conflict reasons published. | source-verified |
| INTERCROP_PROFILES / AMENDMENT_PROFILES | Live in `engine/intercropping.ts` and `engine/soil-amendments.ts`; paid records persisted. | source-verified |
| advanceForageNight / crop work completion | Live Night caller in `engine/labor-system.ts`; `applyFieldOperationCompletion` consumes operations. | source-verified |
| FORAGE_STORAGE / FORAGE_TEST_TURNAROUND_DAYS | Now owned by `engine/forage-constants.ts` (re-exported); all prompt symbol references resolve. | source-verified |

## Claims deliberately not made

- No assertion that any dispatcher path executed successfully at runtime.
- No claim of seed-1 or persona profitability; the committed reference marks seeds 1–3 unprofitable (**committed-artifact**).
- No claim that a helper, constant, or notice without a live caller constitutes an implemented loop.

## Sources read

lat.md/agent-readiness.md, lat.md/remediation-state.md, lat.md/code-quality-improvements.md, lat.md/tool-catalog.md, lat.md/tool-plumbing.md, lat.md/tools.md, lat.md/navigation.md, lat.md/state-model.md, lat.md/state-seams.md, lat.md/invariants.md, lat.md/season-workflows.md; src/farmbench/tools/registry.ts, src/farmbench/tools/input-schema-fallbacks.ts, src/farmbench/runner/dispatcher.ts, src/farmbench/engine/observe.ts, src/farmbench/engine/scoring.ts, src/farmbench/engine/state/invariants.ts. Also lat.md/crops.md, lat.md/crop-operations.md, lat.md/nutrient-herd-detail.md, lat.md/land-water.md, lat.md/environmental-systems.md, lat.md/enterprise-economics.md, lat.md/scheduler.md, lat.md/simulation.md, lat.md/marketing-channels.md, lat.md/finance.md, lat.md/scoring.md; tools/registry/field-work.ts, tools/registry/intercropping.ts, tools/registry/soil-amendments.ts, engine/tillage-policy.ts, engine/crop-plan.ts, engine/intercropping.ts, engine/soil-amendments.ts, engine/crop-nutrients.ts, engine/field-history.ts, engine/crop-quality.ts, engine/crop-operations.ts.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`; changed files `src/farmbench/engine/soil.ts`, `src/farmbench/engine/crop-nutrients.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/tools/registry/intercropping.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
