# Verification — Planting-window farmer

Current-source re-run (rerun3 / batch-047). Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days.

## Method and labels

- **source-verified** — direct reads of named registry/engine symbols and their live callers in current `src/`.
- **committed-artifact** — dated reference baseline; not proof that today's source behaves identically at runtime.
- **historical** — prior leads retained only where current source reconfirms them.
- **runtime-probed** — none. No fixed-seed dispatcher probe, no `bun test`/check chain, no live model provider (no operator authorization).

## Per-finding re-verification

| Finding | Prior status | Current-source check | Result |
|---|---|---|---|
| V28-01 | Open (High) | `createPlantingWorkOrder` now rejects `finalPlantingOverride` with `VALIDATION_ERROR`; past-final warning unconditional; no effectData setter. | FIXED — removed from open findings |
| V28-02 | Open (Medium) | `observability.ts#getReplantAdvice` still prefers caller `plantingDay` (`numberArg`) and caller `rainMmLast48h`. | Still open |
| V28-03 | Open (Low) | `file_acreage_report` lives in `finance.ts`; other coverage tools in `observe.ts`/`insurance.ts`/`scheduler.ts` as cited. | Still open (doc drift) |

## Symbol and caller checks

| Checked symbol / behavior | Current-source result | Class |
|---|---|---|
| finalPlantingOverride rejection | `registry-work-order-planting.ts:993-1002` returns `VALIDATION_ERROR`. | source-verified |
| finalPlantingCoverage override | `timing-curves.ts:974` retains `if (override === true) return 'covered'`, but no caller sets it true. | source-verified |
| getReplantAdvice caller truth | `observability.ts:2469-2489` prefers caller `plantingDay`/`rainMmLast48h`. | source-verified |
| Coverage tool owners | `file_acreage_report` -> `finance.ts:1311`; `get_insurance_status` -> `observe.ts:1158`; `activate_work_order` -> `scheduler.ts:335`. | source-verified |
| Jan-based final dates | `janDayOfYearFromRunDay` conversion used in warning and settlement. | source-verified |

## Claims deliberately not made

- No assertion that any dispatcher path executed successfully at runtime.
- No claim of seed-1 or persona profitability; the committed reference marks seeds 1–3 unprofitable (**committed-artifact**).
- No claim that a helper, constant, or notice without a live caller constitutes an implemented loop.

## Sources read

lat.md/agent-readiness.md, lat.md/remediation-state.md, lat.md/code-quality-improvements.md, lat.md/tool-catalog.md, lat.md/tool-plumbing.md, lat.md/tools.md, lat.md/navigation.md, lat.md/state-model.md, lat.md/state-seams.md, lat.md/invariants.md, lat.md/season-workflows.md; src/farmbench/tools/registry.ts, src/farmbench/tools/input-schema-fallbacks.ts, src/farmbench/runner/dispatcher.ts, src/farmbench/engine/observe.ts, src/farmbench/engine/scoring.ts, src/farmbench/engine/state/invariants.ts. Also lat.md/crops.md, lat.md/weather.md, lat.md/land-water.md, lat.md/information-programs.md, lat.md/finance-night.md, lat.md/crop-operations.md, lat.md/scheduler.md, lat.md/tool-domains.md; tools/registry/observability.ts, tools/registry/observe.ts, tools/registry/field-work.ts, tools/registry/insurance.ts, tools/registry/finance.ts, tools/registry-work-order-planting.ts, tools/registry-work-orders.ts, tools/registry-work-order-activation.ts, engine/timing-curves.ts, engine/phenology.ts, engine/agronomy.ts, engine/water-rights.ts, engine/insurance-engine.ts, engine/programs.ts, engine/finance/lending-night.ts, engine/finance/insurance-night.ts, engine/crop-completion.ts, engine/scoring.ts.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/phenology.ts#stageForStandGdd`, `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `src/farmbench/engine/phenology.ts#solarGddModifier`, `src/farmbench/engine/programs.ts#fsaElectionDayFor`; changed files `src/farmbench/engine/phenology.ts`, `src/farmbench/engine/water-rights.ts`, `src/farmbench/tools/registry-work-order-planting.ts`, `src/farmbench/tools/registry/insurance.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
