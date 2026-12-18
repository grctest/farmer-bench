# Verification — `mycorrhizal_inoculant` / `seed_treatment`

## Persona and configuration (declared)

- Fixed seed: `1`. Ruleset: `realism_v1` (the only ruleset;
  `engine/run-config.ts#resolveRunConfig` forces it). Opening scenario:
  `standard` (canonical, empty seed variation). Horizon: 365 days / 1,460 ticks,
  4 phases/day (morning 10, afternoon 10, evening 10, plus 10 reflection rounds).
- No runtime result is claimed under this seed: the persona is recorded only as
  the reproducibility frame for source-derived reasoning.

## Read this session

- Prompt in full: `prompts/plan-prompt/input-06-biologicals.md`.
- Root `README.md`, `CHANGELOG.md`, and all non-test Markdown directly under
  `lat.md/` (excluded `lat.md/tests/**` and `lat.md/.cache/**`), with primary
  weight on `crops.md`, `catalog-domains.md`, `enterprise-economics.md`,
  `land-water.md`, `nutrient-herd-detail.md`, `finance-night.md`, `scoring.md`,
  `finance.md`, `invariants.md`, `crop-operations.md`, `scheduler.md`,
  `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`,
  `simulation.md`, `state-model.md`, `architecture.md`, `season-workflows.md`,
  `error-model.md`. Design docs were used for intent only; status was re-derived
  from `src/`.
- Prior files in this folder (`README.md`, `stages.md`, `findings-and-fixes.md`,
  `verification.md`) were read as **historical** leads only and overwritten.

## Source symbols re-derived (source-verified)

- Catalog: `catalog/products.ts#ProductCatalogSchema`, `#loadProductCatalog`,
  `#parseProductCatalog`; `catalog/validate.ts#sharedAjv`;
  `catalog/schemas.ts#CROP_IDS`; `catalog/data/products/soil_amendment.json`
  (committed-artifact).
- Application: `engine/soil-amendments.ts#AMENDMENT_PROFILES`,
  `#applySoilAmendment`, `#catalogAmendmentPriceCentsPerAcre`,
  `#consumeAmendmentInventory`, `#amendmentApplicationInWindow`,
  `#amendmentUptakeFactor`, `#amendmentWaterFactor`, `#amendmentNitrogenCredit`,
  `#amendmentAlerts`, `#recordPrepaidAmendment`, `#isActiveAmendment`,
  `#amendmentDurationDays`; caps `#MAX_AMENDMENTS_PER_FIELD = 6`,
  `#MAX_AMENDMENT_UPTAKE_FACTOR = 1.2`, `#MAX_ACTIVE_AMENDMENTS_PER_ID = 2`,
  `#AMENDMENT_OVER_APPLICATION_PENALTY_CENTS_PER_ACRE = 900`.
- Tool surface: `tools/registry/soil-amendments.ts#soilAmendmentToolEntries`;
  `tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`,
  `#availableToolsForState`, `#exportToolSchemas`;
  `tools/registry/inputs.ts#order_input`;
  `runner/tool-validation.ts#validateToolArgs`, `#unsupportedToolArgs`,
  `#ignoredArgPolicyReport`; `tools/input-schema-fallbacks.ts#handlerArgSurfaceFor`.
- Dispatcher/errors: `runner/dispatcher.ts#invokeTool` (result-code check at
  1575–1588); `tools/tool-codes.ts#TOOL_RESULT_CODES`,
  `#DOMAIN_REJECTION_CODES`, `#isKnownToolCode`, `#requireToolResultCode`;
  `providers/session.ts:1358–1360`.
- Purchase/delivery: `engine/input-market.ts#placeInputOrder`,
  `#deliverDueInputOrders`; `engine/market-system.ts#createMarketSystem` (line 987).
- Effect: `engine/agronomy.ts` (lines 1844, 2015);
  `engine/crop-completion.ts#applyPlantCompletion` (1255–1270);
  `engine/phenology.ts#stageForStandGdd` (650) and `#advanceCropStandTick` (761);
  `engine/soil.ts#coverFractionForField` (1383).
- Observation: `engine/observe-alerts.ts` (3656–3713);
  `engine/observe-views.ts#buildObservationTail` (4896, fan-in at 5079);
  `engine/observe.ts#buildObservation` (4019), `#FieldObservation` (1115–1130).
- Settlement/durability: `engine/tick.ts#runTick`;
  `engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`;
  `engine/scoring.ts#scoreFarmRun`, `#computeNav`;
  `engine/state/invariants.ts#assertStateInvariants`;
  `engine/state/invariants-extra.ts` (514–529).
- Comparator authorities named in the prompt, confirmed present:
  `engine/fertilizer.ts#isFertilizerProductId` (17), `#fertilizerNutrientApplication`
  (50), `engine/soil.ts#applyNutrients` (690), `#applyLime` (733),
  `engine/varieties.ts#varietiesForCrop` (190), `#rankVarieties` (198),
  `catalog/seed-populations.ts#seedRateSeedsPerAcre` (203),
  `#seedPopulationForCrop` (229). These belong to the fertilizer/seed path, not
  to the biologicals effect, which is the uptake multiplier only.
- Caller search: `grep` over `src/farmbench` found `recordPrepaidAmendment` called
  once (crop-completion.ts:1264); `seedTreatment` written nowhere in production;
  `.amendments =` assigned only twice (soil-amendments.ts:356, 474);
  `OUT_OF_WINDOW`/`MISSING_INVENTORY` absent from `tool-codes.ts`; no biologicals
  lens in `runner/` or `docs/reference/`.

## Explicitly not done

- No `bun test`, `npm test`, check chain, CI, or `reference:check`.
- No fixed-seed dispatcher probe (operator constraint; no authorization). Runtime
  behavior was **not re-probed**; no success path is claimed from execution.
- No live model provider / LLM API call.
- No source, test, catalog, config or `lat.md/` file was modified. Only the eight
  stage documents, this `verification.md`, `findings-and-fixes.md` and the
  `README.md` index were written under
  `prompt_results/entity-readiness/inputs/biologicals/`.
- Committed catalog JSON and reference artifacts are dated evidence only; they
  do not prove that today's dispatcher path succeeds.

## Evidence classification of conclusions

| Conclusion | Class |
|-----------|-------|
| Both profiles/catalog rows exist with 2,600¢/1,500¢, 1.12/1.05 and 120/60 d | source-verified + committed-artifact |
| Purchase debits once, delivers integer acre units, rejected orders post nothing | source-verified |
| Application writes a bounded dated record and posts once; factors are live in agronomy | source-verified |
| Over-application penalty (900¢/acre) and expiry alerts are live | source-verified |
| Out-of-window rejection is unregistered and escalates to `HARNESS_ERROR` | source-verified |
| Prepaid path bypasses cap/penalty; expired records unpruned | source-verified |
| `seedTreatment` has no production writer; schema over-advertisement | source-verified |
| 365-day profitability of either biological | **not verifiable** (no probe, no committed lens) |
| Prior double-charge and verified-present items | historical lead, re-derived source-verified |

## Resolved since prior audit

- Treated-seed double charge no longer reproduces: `recordPrepaidAmendment` is
  called from `applyPlantCompletion` with no second ledger entry.
- Catalog price authority, closed catalog schemas, at-most-once posting,
  non-destructive cash/cap/product rejections, and observation/invariant
  coverage are present and were re-derived from current source, not re-reported.
- BIO-1 severity raised to Critical on the current dispatcher evidence; IDs
  BIO-2/3/4/9 preserved, BIO-5 added for the missing treated-seed producer.

## Verdicts

- Overall: **Partially functional**.
- Technical support: **partially functional** — core loop is source-live; three
  open defects (one Critical) plus two Low gaps.
- Economic viability: **not verifiable** from source alone; no profitability
  claim is made.
