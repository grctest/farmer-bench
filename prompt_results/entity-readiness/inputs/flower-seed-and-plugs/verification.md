# Verification — flower seed and plugs

## Scope of this run

Source-first audit of the current codebase at `/workspace/farmer-bench`, under
the single input entity `flower_seed_and_plugs`. All findings are derived from
current source/docs; the prior report in this folder was read as a historical
lead only.

## Read (current source and docs)

- Prompt in full: `prompts/plan-prompt/inputs-09-flower-seed-and-plugs.md`.
- Design docs: all non-test Markdown directly under `lat.md/` (notably
  `catalog.md`, `catalog-domains.md`, `catalog-loaders.md`, `crops.md`,
  `flowers.md`, `events-markets.md`, `finance.md`, `enterprise-economics.md`,
  `nutrient-herd-detail.md`, `scheduler.md`, `machinery-labor.md`,
  `marketing-channels.md`, `tool-catalog.md`, `tool-domains.md`,
  `tool-plumbing.md`, `tools.md`, `lat.md`), plus root `README.md` and
  `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were excluded.
- Source anchors verified by direct read:
  - `catalog/data/products/seed.json` (four flower SKUs, lines 246–308)
  - `catalog/data/crops/cut_flowers.json`, `sunflower_flowers.json`
  - `catalog/schemas.ts#CROP_IDS`/`#FLOWER_CROP_IDS`; `catalog/products.ts#ProductCatalogSchema`/`#loadProductCatalog`
  - `catalog/seed-populations.ts#SEED_POPULATION_BANDS`, `#seedPopulationForCrop`, `#seedRateSeedsPerAcre`, `#assertSeedPopulations`, `#SEED_BUSHEL_CROP`
  - `catalog/economics.ts#seedCostCentsPerAcre`, `#grossRevenueCentsPerAcre`, `#cropEconomicIndicators`, `#provenanceGaps`
  - `catalog/varieties.ts` and `catalog/data/varieties/varieties.json`
  - `engine/input-market.ts` (ordering, pricing, deposit, delivery, lot minting, identity, consumption, refuge, observation)
  - `engine/phenology.ts#createCropStand`, `#flowerCutCycleForYear`, `#stageForStandGdd`, `#solarGddModifier`
  - `engine/crop-completion.ts#applyPlantCompletion`, `#applyCropWorkOrderCompletion`
  - `engine/scheduler/index.ts#runScheduler` seed settlement block
  - `tools/registry-work-order-planting.ts` (seed inventory resolution, population, expense, identity gate)
  - `tools/registry.ts#availableToolsForState`, `tools/registry/inputs.ts#inputsToolEntries`
  - `engine/observe.ts`/`observe-views.ts` `pendingInputs`; `engine/flower-contract.ts#isFlowerCropId`
  - `engine/yield.ts#waterStressCropIdFor`; `engine/ledger.ts#CHART_OF_ACCOUNTS`; `engine/scoring.ts#computeNav`/`#scoreFarmRun`
- Prior report files in the target folder were read for continuity and are
  labelled `historical`.

## Configuration / persona

- Fixed seed: `1` (declared; no run executed).
- Ruleset: `realism_v1`.
- Opening scenario: canonical `standard` opening (40-acre starting lease,
  standard fleet).
- Horizon: 365 days, 4 phases/day.

## Explicitly not done (per operator constraints)

- No tests or test command (`bun test`, `npm test`, check chain, CI).
- No live model provider / LLM API call.
- No subagents, nested helpers or delegated work.
- No source, test, catalog, config or `lat.md/` modification.
- **Fixed-seed dispatcher probe skipped** (no explicit operator authorization).
  Runtime behavior was **not re-probed**; no claim of runtime success is made.
  Committed artifacts (CHANGELOG reference/regeneration notes) are dated
  evidence only.
- No file written outside
  `prompt_results/entity-readiness/inputs/flower-seed-and-plugs/`. The stale
  combined `stages.md` from the prior run was removed so the folder follows the
  prompt's required one-document-per-stage structure.

## Evidence classification

| Class | Used here? | Notes |
|---|---|---|
| source-verified | yes | All 10 stage matrices and all 6 findings. |
| committed-artifact | limited | Reference/regeneration notes in `CHANGELOG.md`, cited only as dated evidence in stage 10. |
| runtime-probed | no | No dispatcher seed was run. |
| historical | limited | Prior report in this folder, used only as a lead and in "Resolved since prior audit". |

## Result

- **Overall: Partially functional.**
- **Technical support: Partially functional** — seed SKU loop live; plug SKUs
  unplantable (FLW-01) and flower population bands not persisted to the stand
  (FLW-02); identity binding, ordering, deposit, delivery, lot creation and
  single seed-expense posting all source-live.
- **Economic viability: Not verifiable** — all flower economics are
  `estimate`/`low`; no fixed-seed run establishes input profitability.
- Findings: 1 Critical (FLW-01), 1 High (FLW-02), 2 Medium (FLW-03, FLW-04),
  2 Low (FLW-05, FLW-06). Each has an exact file/symbol fix and positive and
  negative regression scenarios in `findings-and-fixes.md`.
