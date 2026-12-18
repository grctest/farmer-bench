# Verification — corn → soybean rotation seam

## Read (docs first)

- All focused non-test design docs under `lat.md/`: `lat.md/crops.md` (crop entity
  contract, "Yield and harvest", "Crop quality and rotation memory", "Nutrients and
  fertilizer"), `lat.md/land-water.md#Crop history and rotation`,
  `lat.md/nutrient-herd-detail.md#Timing and retention`, `lat.md/lat.md`,
  `lat.md/simulation.md#Phase clock`, and the implementation-map docs
  `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`.
- Root `README.md` and `CHANGELOG.md`.
- Prompt `prompts/plan-prompt/crops-18-corn-soybean-rotation-seam.md` in full.
- Prior report in the target folder (historical lead only), including RS-01/02/03.
- Source (current): `engine/field-history.ts`, `engine/yield.ts`,
  `engine/crop-nutrients.ts`, `engine/nutrient-demand.ts`, `engine/crop-quality.ts`,
  `engine/crop-zones.ts`, `engine/crop-zone-commit.ts`,
  `engine/crop-completion.ts`, `engine/crop-completion-harvest.ts`,
  `engine/agronomy.ts`, `engine/observe-views.ts`, `engine/observe-alerts.ts`,
  `engine/scheduler/index.ts`, `engine/clock.ts`, `engine/scoring.ts`,
  `engine/state/invariants-extra.ts`, `tools/registry.ts`,
  `tools/registry-types.ts`, `tools/registry/field-work.ts`,
  `tools/registry/harvest-logistics.ts`, `tools/registry/observability.ts`,
  `tools/registry-work-order-planting.ts`, `tools/registry-work-order-harvest.ts`,
  `tools/registry-work-orders.ts`, `tools/schema-extras.ts`,
  `tools/input-schema-fallbacks.ts`, `runner/tool-validation.ts`,
  `runner/dispatcher.ts`, `catalog/data/crops/{corn,soybean,cover_mix}.json`.

## Configuration recorded for evidence

| Parameter | Value |
|---|---|
| Seed | `3` (recorded persona; reference-profitable per committed artifact — not executed) |
| Ruleset | `realism_v1` (`run-config.ts#DEFAULT_CONFIG.rulesetId`) |
| Opening | canonical working farm, standard opening strip zones on every field |
| Horizon | 365 days, 4 phases/day, 1,460 ticks |

## Not done (operator constraints)

- No `bun test`, `npm test`, check chain, CI, or harness of any kind.
- No fixed-seed dispatcher probe (no explicit authorization); **runtime behavior was
  not re-probed**. All conclusions are source-derived; none claim runtime success.
- No live model provider / LLM API.
- No modification to source, tests, catalogs, config or `lat.md/`.
- No persistent state was written outside the report folder.

## Verification method

Start at `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
`availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool`
→ handler → engine mutation → scheduler/Night → observation → ledger/scoring →
invariants. For every named helper in section 4 of the prompt, all callers were
searched across `src/farmbench/`; a helper with no live caller was reported as dead
(RS-C) rather than assumed implemented. Stage results use the seven gates
E/R/X/F/O/S/P from the prompt.

## Evidence-class register

| Class | Used for |
|---|---|
| source-verified | all current-code findings, arithmetic and control-flow claims |
| committed-artifact | seed-3 profitability note in `CHANGELOG.md` (dated, not re-run) |
| runtime-probed | none |
| historical | prior report's RS-01/02/03, used only as leads |

## Result

Overall **Partially functional**. Technical support is present for history,
establishment quality and the nutrient hand-off; the 5/10/15% continuous-corn ladder
is bypassed on the default zoned path (RS-A, High) and the soybean legume credit is a
flat catalog constant (RS-B, Medium), with four Low helper/schema/observability gaps.
Economic viability is **not established** by this source-only audit.
