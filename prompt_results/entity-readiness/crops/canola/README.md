# canola — FarmBench individual-entity readiness audit

Entity: `canola` ("Canola/rapeseed (spring type)"), audited against
`prompts/plan-prompt/crops-08-canola.md`. This is a **source-verified re-run** of
the current codebase; the prior report in this folder is treated as a historical
lead only.

## Persona / evidence configuration

- Fixed seed: `1` (declared as the audit's fixed seed; **not** re-probed).
- Ruleset: `realism_v1`; opening: canonical `standard` opening; horizon: 365
  crop days / 4 phases (M/A/E/N).
- Evidence classes used: **source-verified**, **committed-artifact**,
  **historical** (prior-report lead). No **runtime-probed** evidence: per the
  operator constraint, no tests, check chain, live provider, or fixed-seed
  dispatcher probe were run. Committed reference artifacts are dated, not
  proof of today's runtime behavior.

## Overall verdict

- **Overall: Partially functional.**
- **Technical support:** fully functional for stages 1–12 (all seven gates
  E/R/X/F/O/S/P pass on static evidence for the canola loop). Stage 13
  (profit/invariants/repeatability) is **partially functional / not verifiable**
  because no fixed-seed run was performed.
- **Economic viability: not established.** No runtime probe means neither
  generic reference profitability nor any per-seed canola profitability can be
  claimed. The paid-hive cost/benefit and the no-legume-credit NAV effect are
  source-verified as modeled paths, not as measured returns.

## Stage index (section 3)

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity, catalog and discovery | Fully functional | [stage-01](stage-01-identity-catalog-discovery.md) |
| 2 | Site and soil (best/worst ground, legume boundary) | Fully functional | [stage-02](stage-02-site-and-soil.md) |
| 3 | Nutrition (80 lb/ac N, no legume credit) | Fully functional | [stage-03](stage-03-nutrition.md) |
| 4 | Weather, climate and pollination (`fs25_boosted`) | Fully functional | [stage-04](stage-04-weather-and-pollination.md) |
| 5 | Management practices (0.65 stand, hives, no-till) | Fully functional | [stage-05](stage-05-management-practices.md) |
| 6 | Planting calendar (Mar 15–Apr 15, day 140) | Fully functional | [stage-06](stage-06-planting-calendar.md) |
| 7 | Growth and monitoring (1,100 GDD, stage gates) | Fully functional | [stage-07](stage-07-growth-and-monitoring.md) |
| 8 | Harvest timing (Jul 25–Aug 15, moisture) | Fully functional | [stage-08](stage-08-harvest-timing.md) |
| 9 | Harvest execution and quality grading | Fully functional | [stage-09](stage-09-harvest-execution-and-grading.md) |
| 10 | Sale economics by quality grade | Fully functional | [stage-10](stage-10-sale-economics.md) |
| 11 | Storage rot and spoilage-to-price | Fully functional | [stage-11](stage-11-storage.md) |
| 12 | Unsellable and failed output | Fully functional | [stage-12](stage-12-unsellable-output.md) |
| 13 | Profit, invariants and repeatability | Partially functional / not verifiable | [stage-13](stage-13-profit-repeatability.md) |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Headline source-verified anchors

- `src/farmbench/catalog/data/crops/canola.json`: GDD base 5 / upper 30 /
  1,100 °C-days, `vernalization_included: false`, 5.5 lb/ac seed, 0.65 final
  stand, 60 bu/ac ceiling, 1,050¢/bu spot reference, `pollination_effect:
  fs25_boosted`, flags `pollination_dependent` + `storage_sensitive`,
  `nitrogen_credit_lb_ac: null`, `nitrogen_reference_lb_ac: 80`.
- `src/farmbench/catalog/schemas.ts#crops#CROP_IDS` includes `canola`;
  `src/farmbench/catalog/crops.ts#findCropDefinition` resolves it.
- `src/farmbench/engine/crop-quality.ts#LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS`
  contains `canola` → no +2% legume quality bonus;
  `src/farmbench/engine/crop-zones.ts#LEGUME_N_CREDIT_LB_AC` has no `canola` key
  and `src/farmbench/engine/crop-completion-harvest.ts` gates the harvest N
  credit to `crop.id === 'soybean'` → no legume N credit for canola. The
  boundary keys on the crop's own identity, **not** a broad oilseed category.
- `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` folds
  `typical_final_stand_fraction` (0.65) into the realised yield population
  factor; `src/farmbench/engine/bees.ts#CROP_POLLINATION.canola` = `[0.5 hives/ac,
  fs25_boosted 0.5]` and `src/farmbench/engine/phenology.ts` multiplies the
  flowering pollination factor into biological yield — the hive boost is live.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` is the single
  sale-price authority called by spot, direct, elevator, specialty and contract
  outlets; caller price keys are filtered at the tool boundary.
