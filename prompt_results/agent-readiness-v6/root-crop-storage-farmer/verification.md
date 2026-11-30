# Verification — Root-crop storage specialist (potatoes and sugar beets)

Current-source re-run (rerun3 / batch-047). Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days.

## Method and labels

- **source-verified** — direct reads of named registry/engine symbols and their live callers in current `src/`.
- **committed-artifact** — dated reference baseline; not proof that today's source behaves identically at runtime.
- **historical** — prior leads retained only where current source reconfirms them.
- **runtime-probed** — none. No fixed-seed dispatcher probe, no `bun test`/check chain, no live model provider (no operator authorization).

## Per-finding re-verification

| Finding | Prior status | Current-source check | Result |
|---|---|---|---|
| F24-01 | Open (High) | Direct read of `storage.ts#store_root_crop` still shows caller `clampCondition`/`frostProtection` persisted with `protected` default; `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` applies it with no protection-specific gate. | Still open (refined to note the default) |

## Symbol and caller checks

| Checked symbol / behavior | Current-source result | Class |
|---|---|---|
| potatoBlightQuality / potatoCureOutcome / sugarBeetQuality | Live in `engine/crop-quality.ts`, called from harvest completion. | source-verified |
| advanceStoredCropQuality live callers | `engine/agronomy.ts`, `engine/market-system.ts`, `engine/state/storage-state.ts`. | source-verified |
| rootQuantityCwt / rootOccupancyCwt | Live in `engine/storage-logistics.ts`; cwt/t conversion validated. | source-verified |
| Grain drying not applied to roots | `safeStorageMoisture`/`binPrepSpoilageMultiplier` are grain-only; no root-lot caller found. | source-verified |

## Claims deliberately not made

- No assertion that any dispatcher path executed successfully at runtime.
- No claim of seed-1 or persona profitability; the committed reference marks seeds 1–3 unprofitable (**committed-artifact**).
- No claim that a helper, constant, or notice without a live caller constitutes an implemented loop.

## Sources read

lat.md/agent-readiness.md, lat.md/remediation-state.md, lat.md/code-quality-improvements.md, lat.md/tool-catalog.md, lat.md/tool-plumbing.md, lat.md/tools.md, lat.md/navigation.md, lat.md/state-model.md, lat.md/state-seams.md, lat.md/invariants.md, lat.md/season-workflows.md; src/farmbench/tools/registry.ts, src/farmbench/tools/input-schema-fallbacks.ts, src/farmbench/runner/dispatcher.ts, src/farmbench/engine/observe.ts, src/farmbench/engine/scoring.ts, src/farmbench/engine/state/invariants.ts. Also lat.md/crop-operations.md, lat.md/crops.md, lat.md/marketing-channels.md, lat.md/events-markets.md, lat.md/enterprise-economics.md, lat.md/compliance-trade.md, lat.md/environmental-systems.md, lat.md/weather.md, lat.md/finance.md, lat.md/finance-night.md, lat.md/scoring.md; tools/registry/storage.ts, tools/registry/operations.ts, tools/registry/markets-tool-sell-spot.ts, engine/crop-quality.ts, engine/storage-logistics.ts, engine/markets.ts, engine/market-sale-paths.ts, engine/harvest.ts, engine/application-constraints.ts, engine/drying.ts, engine/scoring.ts, engine/observe-views.ts.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`; changed files `src/farmbench/engine/drying.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/engine/crop-quality.ts`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
