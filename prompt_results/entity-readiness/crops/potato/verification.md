# Verification — potato re-audit

## What was read (source-first)

Design docs (non-test Markdown directly under `lat.md/`, excluding `lat.md/tests/**`
and `lat.md/.cache/**`), in phase of emphasis:

- `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/land-water.md`,
  `lat.md/weather.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/scheduler.md`,
  `lat.md/machinery-labor.md`, `lat.md/marketing-channels.md`,
  `lat.md/events-markets.md`, `lat.md/finance.md`, `lat.md/tool-catalog.md`,
  `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`,
  `lat.md/compliance-trade.md`, `lat.md/scoring.md`;
- plus the remaining non-test `lat.md/*.md` pages scanned for potato adjacency,
  root `README.md` and `CHANGELOG.md`.
- `prompts/plan-prompt/crops-12-potato.md` read in full.

Current source files read/grepped (exact symbols are cited in the stage documents):

- Catalog: `catalog/data/crops/potato.json`, `catalog/data/equipment.json`,
  `catalog/data/grain-handling.json`, `catalog/data/markets/markets.json`,
  `catalog/crops.ts`, `catalog/schemas.ts`, `catalog/seed-populations.ts`,
  `catalog/loader.ts`, `catalog/data/realism/calibration.json`.
- Timing/phenology/yield: `engine/timing-curves.ts`, `engine/phenology.ts`,
  `engine/yield.ts`, `engine/agronomy.ts`, `engine/pests.ts`, `engine/weather.ts`,
  `engine/crop-kill-gates.ts`.
- Quality/nutrients/soil: `engine/crop-quality.ts`, `engine/crop-nutrients.ts`,
  `engine/nutrient-demand.ts`, `engine/soil.ts`, `engine/soil-grading.ts`,
  `engine/field-history.ts`, `engine/bees.ts`, `engine/specialty-contracts.ts`.
- Harvest/storage/sale: `engine/harvest.ts`, `engine/harvest-moisture.ts`,
  `engine/crop-completion.ts`, `engine/crop-completion-harvest.ts`,
  `engine/storage-logistics.ts`, `engine/market-sale-paths.ts`, `engine/markets.ts`,
  `engine/elevator.ts`, `engine/grade-discounts.ts`.
- Plumbing: `tools/registry.ts`, `tools/tool-codes.ts`,
  `runner/dispatcher.ts`, `runner/tool-validation.ts`, `engine/tick.ts`,
  `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/ledger.ts`,
  `engine/scoring.ts`, `engine/state/invariants.ts` (+ sensing/marketing/water
  sub-invariant), `engine/scheduler/machine-capability.ts`,
  `engine/scheduler/carry-over.ts`, `tools/registry/observability.ts`,
  `tools/registry/storage.ts`, `tools/registry/markets-tool-sell-spot.ts`,
  `tools/registry/markets-specialty.ts`, `tools/registry/market-channels.ts`,
  `tools/registry-work-order-planting.ts`.

Historical leads consulted **after** forming source findings: the four files that
were in `prompt_results/entity-readiness/crops/potato/` before the re-run
(`README.md`, `stages.md`, `findings-and-fixes.md`, `verification.md`). They were
used only to check supersession, not to establish current status.

## Configuration recorded for any evidence used

| Field | Value |
|---|---|
| Seed | `3` (fixed, published reference seed) |
| Ruleset | `realism_v1` |
| Opening | canonical `buildStartingState` / standard 365-day opening |
| Horizon | 365 days / 1,460 ticks, 4 phases/day |
| Provider | none (no live model/LLM API call) |

## Deliberately not done

- No `bun test`, `npm test`, check chain, CI, or test harness of any kind
  (explicit operator prohibition to save compute).
- No fixed-seed dispatcher probe or runtime invocation (no explicit operator
  authorization). Runtime behavior was **not re-probed**; every claim is
  `source-verified` or `committed-artifact`, never `runtime-probed`.
- No source, test, catalog, config or `lat.md/` file was modified; only the report
  markdown files in `prompt_results/entity-readiness/crops/potato/` were written.

## Result

- Overall: **Partially functional**.
- Technical support: **Partially functional** — core loop wired end to end, with
  a Critical result-code registration defect (POT-C1) and a High advisory-only
  potato outlet refusal gap (POT-H1).
- Economic viability: **Not verifiable** — no fixed-seed 365-day potato run or
  economics lane was executed; the 550 cwt/ac × 1,200¢/cwt reference is a paper
  gross.
- Findings: 1 Critical, 1 High, 4 Medium, 2 Low. Exact fixes and positive/negative
  regression scenarios are in `findings-and-fixes.md`.
