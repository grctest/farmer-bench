# Soybean entity readiness audit

Audit of the `soybean` field crop ("Soybeans") as one narrow FarmBench entity, following
`prompts/plan-prompt/crops-03-soybean.md`. Source-first, read-only: no tests, check chain or
live model provider was run.

## Overall verdict: Partially functional

- **Technical support:** Supported end to end with material gaps. The public loop exists -
  catalog identity, `plant_field` -> scheduler -> agronomy growth -> `harvest_field` -> lot mint ->
  bin storage -> Night shrink/aging -> spot/elevator/direct/specialty sale -> ledger/NAV - and most
  soybean-specific helpers are live. Advertised gates that are missing or divergent: no hard
  catalog-yield bound, a specialty outlet that skips the sample-grade and shrink gates, an
  inconsistent elevator drying-fee authority, an SB-05 contract check that cannot see specialty
  contracts, a high-oleic premium with no oil-quality gate, and no frost gate for soybean.
- **Economic result:** Not established. Catalog arithmetic at the published 1,150 c/bu and
  70 bu/ac ceiling gives 80,500 c/ac gross and a 70,800 c/ac seed+N gross-margin indicator before
  P/K, machinery, drying, freight and land rent, but realised yield is stress-limited and no
  fixed-seed 365-day run was authorized to measure a full season. Do not read the reference
  numbers as soybean profitability.

## Recorded configuration (for reasoning; no run executed)

- Seed `1`; ruleset `standard` (run-modes difficulty `standard`, observability `full`, realism
  spatial defaults with 1 m grid and zones); opening scenario `standard` (40-acre leased
  F-001, two opening strips at 108-120% / 92-80% yield potential); horizon 365 days / 1,460 ticks.
- Every stage document repeats this record. Runtime behaviour is marked **not re-probed**.

## Evidence classes

| Label | Meaning |
|---|---|
| source-verified | Read directly in current `src/` or catalog JSON |
| committed-artifact | Shipped catalog/document artifact (dates evidence only) |
| runtime-probed | Executed through the engine/dispatcher - **none in this audit (not authorized)** |
| historical | Prior report or changelog statement, not proof of current status |

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 | [Identity, catalog and discovery](stage-01-identity-catalog-discovery.md) | Supported |
| 2 | [Site and soil](stage-02-site-and-soil.md) | Supported |
| 3 | [Nutrition](stage-03-nutrition.md) | Supported |
| 4 | [Weather and climate](stage-04-weather-climate.md) | Supported with gaps |
| 5 | [Management practices](stage-05-management-practices.md) | Supported |
| 6 | [Planting calendar](stage-06-planting-calendar.md) | Supported |
| 7 | [Growth and monitoring](stage-07-growth-monitoring.md) | Supported with gaps |
| 8 | [Harvest timing](stage-08-harvest-timing.md) | Partially supported |
| 9 | [Harvest execution and grading](stage-09-harvest-execution-grading.md) | Partially supported |
| 10 | [Sale economics by grade](stage-10-sale-economics.md) | Partially supported |
| 11 | [Storage and spoilage-to-price](stage-11-storage-spoilage.md) | Supported |
| 12 | [Unsellable and failed output](stage-12-unsellable-output.md) | Supported with gaps |
| 13 | [Profit, invariants and repeatability](stage-13-profit-invariants-repeatability.md) | Partially supported / economic not established |

## Findings and verification

- [findings-and-fixes.md](findings-and-fixes.md) - 17 ranked findings (2 High, 6 Medium, 9 Low),
  each with an exact fix and positive/negative regression scenarios.
- [verification.md](verification.md) - symbol-by-symbol verification ledger, prompt-claim
  discrepancies and evidence limitations.

## Method

1. Design docs read first: every non-test Markdown under `lat.md/` named by the prompt plus root
   `README.md` and `CHANGELOG.md`.
2. Reality re-derived from current code: `TOOL_REGISTRY` entries, handlers, engine helpers,
   scheduler/Night callers and invariants for each stage.
3. Prior reports consulted only afterwards; `prompt_results/entity-readiness/crops/soybean/`
   (now replaced) claimed SB-01..SB-04. SB-02 and SB-03 are no longer reproducible in current
   source; nothing was re-reported as open on prior-report say-so.
