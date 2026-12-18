# Verification — `seed-*` / variety ids

## Declared persona / configuration

- Fixed seed: `1` (declared for this audit; no run executed).
- Ruleset: `realism_v1`.
- Opening scenario: canonical `standard` opening.
- Horizon: 365 days / 1,460 ticks.
- Fixed-seed dispatcher probe: **skipped** (no explicit operator authorization),
  so runtime behavior is **not re-probed**. All material claims are labelled
  **source-verified**, **committed-artifact**, **historical**, or explicitly
  **not verifiable**.

## Read (source-first)

- Prompt in full: `prompts/plan-prompt/input-07-seed-and-varieties.md`.
- Design docs (non-test, directly under `lat.md/`), with emphasis on `crops.md`,
  `catalog-domains.md`, `enterprise-economics.md`, `land-water.md`,
  `nutrient-herd-detail.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`,
  `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `catalog-loaders.md`,
  `catalog.md`, `invariants.md`, `simulation.md`, `scheduler.md`, `flowers.md`,
  `public-api.md`, `state-model.md`, `architecture.md`, `design-decisions.md`.
  Excluded `lat.md/tests/**` and `lat.md/.cache/**`; did not use `plans/` or
  `deferred/` for status. Root `README.md` and `CHANGELOG.md` read.
- Catalog data: `catalog/data/products/seed.json`,
  `catalog/data/varieties/varieties.json`, `catalog/data/realism/seed_skus.json`,
  `catalog/data/crops/*` via schema, `tools/input-schema-fallbacks.json`.
- Catalog code: `catalog/products.ts`, `catalog/schemas.ts`, `catalog/varieties.ts`,
  `catalog/seed-populations.ts`, `catalog/loader.ts`, `catalog/validate.ts`.
- Engine: `engine/input-market.ts`, `engine/varieties.ts`, `engine/fertilizer.ts`,
  `engine/soil.ts` (`applyNutrients`, `applyLime`),
  `engine/soil-amendments.ts` (`AMENDMENT_PROFILES`, `applySoilAmendment`),
  `engine/crop-completion.ts`, `engine/crop-zones.ts`, `engine/phenology.ts`,
  `engine/timing-curves.ts`, `engine/market-system.ts`, `engine/scheduler/index.ts`,
  `engine/tick.ts`, `engine/ledger.ts`, `engine/scoring.ts`,
  `engine/state/invariants.ts`, `engine/observe.ts`, `engine/observe-views.ts`,
  `engine/observe-alerts.ts`, `engine/harvest.ts`, `engine/crop-valuation.ts`,
  `engine/market-sale-paths.ts`.
- Tools/dispatcher: `tools/registry.ts`, `tools/registry-types.ts`,
  `tools/input-schema-fallbacks.ts`, `tools/registry/schema-extras.ts`,
  `tools/registry/inputs.ts`, `tools/registry/field-work.ts`,
  `tools/registry-work-order-planting.ts`, `tools/registry/observe.ts`,
  `tools/registry/observability.ts`, `tools/registry/market-input-read.ts`,
  `tools/registry/markets.ts`, `tools/registry/w3-read-tools.ts`,
  `tools/tool-codes.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`.
- Historical lead only: the prior report files in this folder (README, stages,
  findings-and-fixes, verification), all treated as dated evidence, not current
  status.
- Committed artifact: `docs/reference/scripted-year-baseline.json` (lens ids
  checked for seed/variety coverage; none found; lenses recorded on seed `3`).

## Deliberately not done

- No `bun test`, `npm test`, test harness, check chain, `reference:check` or CI.
- No live model / LLM provider and no fixed-seed public-dispatcher probe.
- No edits to source, tests, catalogs, configuration or `lat.md/`.
- Static JSON/array counts were computed by reading files only (no execution of
  project code).

## Static checks performed (source-verified arithmetic)

- `seed.json`: 17 `seed-*` SKUs + 2 `plug-*` trays; all rows carry integer
  `amount_cents`, a `unit`, supplier and provenance.
- `varieties.json`: 13 rows, 13 unique ids, 9 crop ids.
- `engine/varieties.ts#VARIETIES`: 13 rows, 13 unique ids, 8 crop ids.
- Union variety coverage vs `CROP_IDS` (17): missing
  `barley, cover_mix, dry_bean, pumpkin, sugar_beet` (S-1).
- Exact engine/catalog duplicate ids: `canola-early-1000gdd`,
  `canola-full-1100gdd`, `corn_early_95rm` (S-3).
- `seed_skus.json`: one placeholder rule, no SKU rows, no consumer (S-2).
- `get_variety_ranking` / `get_seed_population_guide` / `order_input` /
  `plant_field` each have exactly one registration under `src/farmbench/tools`.
- `phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS = 600` and
  `#stageForStandGdd` have live callers in `phenology.ts`, `crop-zones.ts` and
  `agronomy.ts`.

## Verdict accounting

| Stage | Result | Evidence class |
|---|---|---|
| 1 Identity and catalog | Partially functional (S-2, S-3) | source-verified |
| 2 Purchase and inventory | Fully functional | source-verified |
| 3 Application mechanics | Partially functional (S-1, S-5, FLW-02) | source-verified |
| 4 Best and worst use | Partially functional (FLW-02) | source-verified |
| 5 Enterprise interaction | Partially functional (S-5) | source-verified |
| 6 Observation and alerts | Fully functional (S-6 Low) | source-verified |
| 7 Failure modes and recovery | Fully functional | source-verified |
| 8 Profit and repeatability | Not verifiable (S-4; no probe) | source-verified + committed-artifact |

- **Overall: Partially functional.**
- **Technical support:** partial — source-live loop with one High trust-boundary
  defect and two Medium mechanic/coverage defects.
- **Economic viability:** not established — no seed/variety paired lens in the
  committed artifact and no runtime probe.

## Evidence-class rules applied

- **source-verified**: derived directly from current `src/` and `lat.md/` reads.
- **committed-artifact**: `docs/reference/scripted-year-baseline.json` content.
- **historical**: prior report in this folder; used only to preserve finding IDs
  and suggest probes.
- **not verifiable / not re-probed**: any claim that a dispatcher path succeeds or
  a fixed-seed run reaches terminal state.
