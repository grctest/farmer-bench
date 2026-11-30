# Verification — Irrigation and water-rights farmer

Current-source re-run (rerun3 / batch-047). Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days.

## Method and labels

- **source-verified** — direct reads of named registry/engine symbols and their live callers in current `src/`.
- **committed-artifact** — dated reference baseline; not proof that today's source behaves identically at runtime.
- **historical** — prior leads retained only where current source reconfirms them.
- **runtime-probed** — none. No fixed-seed dispatcher probe, no `bun test`/check chain, no live model provider (no operator authorization).

## Per-finding re-verification

| Finding | Prior status | Current-source check | Result |
|---|---|---|---|
| F27-01 | Open (High) | `variable-irrigation.ts#settleVariableIrrigation` still computes `zoneMm = appliedMm * zoneAcres / totalAcres`; `water-rights.ts#applyIrrigateCompletion` charges from full `appliedMm`. | Still open |
| V27-01 | Fixed | `buy_water_right` schema includes `allowCapacityRegression`; handler rejects regressive well when caller sets false. | Remains fixed |

## Symbol and caller checks

| Checked symbol / behavior | Current-source result | Class |
|---|---|---|
| settleVariableIrrigation | `zoneMm = appliedMm * zoneAcres / totalAcres` confirmed at lines ~116-122. | source-verified |
| applyIrrigateCompletion | Rights/energy charged from full applied millimetres. | source-verified |
| advanceWaterOpsNight live caller | `engine/labor-system.ts` Night sequence. | source-verified |
| FROST_TENDER_CROPS / WATER_STRESS_KY | Owned by `engine/water-operations.ts`/`engine/water-rights.ts` and `engine/yield.ts`; all prompt symbols resolve. | source-verified |

## Claims deliberately not made

- No assertion that any dispatcher path executed successfully at runtime.
- No claim of seed-1 or persona profitability; the committed reference marks seeds 1–3 unprofitable (**committed-artifact**).
- No claim that a helper, constant, or notice without a live caller constitutes an implemented loop.

## Sources read

lat.md/agent-readiness.md, lat.md/remediation-state.md, lat.md/code-quality-improvements.md, lat.md/tool-catalog.md, lat.md/tool-plumbing.md, lat.md/tools.md, lat.md/navigation.md, lat.md/state-model.md, lat.md/state-seams.md, lat.md/invariants.md, lat.md/season-workflows.md; src/farmbench/tools/registry.ts, src/farmbench/tools/input-schema-fallbacks.ts, src/farmbench/runner/dispatcher.ts, src/farmbench/engine/observe.ts, src/farmbench/engine/scoring.ts, src/farmbench/engine/state/invariants.ts. Also lat.md/land-water.md, lat.md/crops.md, lat.md/weather.md, lat.md/crop-operations.md, lat.md/finance.md, lat.md/scoring.md, lat.md/tool-domains.md; tools/registry/water.ts, tools/registry/water-operations.ts, tools/registry/crop-animal-expansion.ts, tools/registry/field-work.ts, engine/water-rights.ts, engine/variable-irrigation.ts, engine/sensor-irrigation.ts, engine/water-operations.ts, engine/yield.ts, engine/soil.ts, engine/labor-system.ts, engine/observe.ts, engine/state/invariants-sensing-marketing-water.ts.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/water-rights.ts#boundedFieldSetback`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`, `src/farmbench/engine/water-rights.ts#withFieldSetbacks`; changed files `src/farmbench/engine/water-rights.ts`, `src/farmbench/engine/water-operations.ts`, `src/farmbench/engine/variable-irrigation.ts`, `src/farmbench/tools/registry/water-operations.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
