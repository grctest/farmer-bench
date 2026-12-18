# Verification — `fertilizer-p2o5` / `fertilizer-k2o`

## Persona and configuration (declared, not executed)

- Seed: `1` (fixed). Ruleset: `realism_v1`. Opening scenario: canonical `standard`.
- Horizon: 365 days, 4 phases/day (1,460 ticks).
- No live model provider, no LLM API, no dispatcher probe. **Runtime behavior was
  not re-probed**; all stage verdicts rest on static file/symbol evidence and
  source-derived arithmetic. No dispatcher success is claimed.

## What was read

- Prompt in full: `prompts/plan-prompt/input-02-phosphate-potash-fertilizer.md`.
- Design corpus: all non-test Markdown directly under `lat.md/`, with emphasis on
  `crops.md`, `catalog-domains.md`, `enterprise-economics.md`, `land-water.md`,
  `nutrient-herd-detail.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`,
  `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `crop-operations.md`,
  `scheduler.md`, `weather.md`, `invariants.md`, `precision-agronomy.md`,
  `environmental-systems.md`, `validity-evidence.md`, `engine-support.md`, and
  root `README.md` / `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**`
  were not used as status evidence. Status was not taken from `plans/` or
  `deferred/`.
- Prior report in this folder (`README.md`, `stages.md`, `findings-and-fixes.md`,
  `verification.md` dated 2026-12-16) and
  `prompt_results/agent-environmental-readiness-v2/nutrient-sufficiency-uptake-farmer/02-product-to-nutrient.md`
  were consulted as **historical** leads only; every claim was re-derived from
  current `src/`.
- Source files read (non-exhaustive symbol anchors):
  `src/farmbench/catalog/data/products/fertilizer.json`,
  `catalog/products.ts`, `catalog/loader.ts`, `catalog/schemas.ts`,
  `catalog/seed-populations.ts`,
  `engine/fertilizer.ts`, `engine/soil.ts`, `engine/input-market.ts`,
  `engine/market-system.ts`, `engine/nutrient-timing.ts`, `engine/nutrient-demand.ts`,
  `engine/crop-nutrients.ts`, `engine/crop-operations.ts`, `engine/crop-completion.ts`,
  `engine/crop-zone-commit.ts`, `engine/scheduler/index.ts`,
  `engine/agronomy.ts`, `engine/agronomy-field-weather.ts`,
  `engine/spatial-nutrients-spray-health.ts`, `engine/spatial/grid-tick.ts`,
  `engine/observe.ts`, `engine/observe-views.ts`, `engine/varieties.ts`,
  `engine/soil-variable-rate.ts`, `engine/tick.ts`, `engine/ledger.ts`,
  `engine/scoring.ts`, `engine/state/invariants.ts`,
  `tools/registry/inputs.ts`, `tools/registry/field-work.ts`,
  `tools/registry/markets.ts`, `tools/registry/observability.ts`,
  `tools/registry/observability-variable-rate.ts`, `tools/registry/scheduler.ts`,
  `tools/registry-work-orders.ts`, `tools/registry-work-order-zones.ts`,
  `tools/registry/schema-extras.ts`, `tools/tool-codes.ts`,
  `tools/input-schema-fallbacks.ts`, `tools/input-schema-fallbacks.json`,
  `engine/systems.ts`.
- Committed artifacts checked: `docs/reference/tools/observe.json` (runoff
  readout description) and `docs/reference/scripted-year-baseline.json`
  (120 lens counterfactuals, no P/K lens; three reference attempts unprofitable
  as reported in `lat.md/validity-evidence.md`). These are **committed-artifact**
  evidence, not proof of today's dispatcher behavior.

## Explicitly not done

- No `bun test`, `npm test`, check chain, CI, or any test harness.
- No fixed-seed public-dispatcher probe (no operator authorization).
- No live model provider / LLM API call.
- No modification of source, tests, catalogs, config, or `lat.md/`; only the
  report markdown in `prompt_results/entity-readiness/inputs/phosphate-potash/`
  was written.

## Evidence classes used

- **source-verified**: every stage finding, the P 12 / K 90 kg/ha thresholds,
  P₂O₅→P 0.4364 and K₂O→K 0.8302 conversions, 300 lb/ac cap, ledger posting
  chain, invariant and NAV coverage.
- **committed-artifact**: reference-year unprofitability and the absence of a
  P/K response lens in `docs/reference/scripted-year-baseline.json`.
- **runtime-probed**: none.
- **historical**: prior folder report and the nutrient-sufficiency environmental
  audit leads; cross-checked, not relied upon.

## Result

Overall **Partially functional**; technical support **partially functional**;
economic viability **not verifiable**. Seven open findings: 1 High (PK-11),
3 Medium (PK-12, PK-13, PK-1), 3 Low (PK-8, PK-9, PK-7). One prior Medium
finding (PK-10) is resolved in current source; see the "Resolved since prior
audit" subsection of `findings-and-fixes.md`.
