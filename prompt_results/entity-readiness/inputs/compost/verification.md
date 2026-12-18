# Verification — `compost`

## What was read (current source / docs)

- Prompt in full: `prompts/plan-prompt/input-04-compost.md`.
- Design docs (`lat.md/` non-test Markdown focus set): `crops.md` (Nutrients and fertilizer;
  Soil amendments and biologicals), `catalog-domains.md`, `enterprise-economics.md`,
  `nutrient-herd-detail.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`,
  `tool-plumbing.md`, `tools.md`, `error-model.md`, `land-water.md`; plus root `README.md` and
  `CHANGELOG.md` (compost/amendment entries). `lat.md/tool-catalog.md`, `tool-plumbing.md` and
  `tools.md` were used as the implementation map. No `plans/` or `deferred/` used for status.
- Source anchors traced (all `src/farmbench/...`):
  - Catalog: `catalog/products.ts#ProductCatalogSchema/#loadProductCatalog/#parseProductCatalog`,
    `catalog/schemas.ts#CROP_IDS`, `catalog/data/products/soil_amendment.json#compost`.
  - Engine: `engine/soil-amendments.ts` (whole file), `engine/crop-nutrients.ts#amendmentNitrogenCreditPerTick`,
    `engine/agronomy.ts` (uptake/water/N call sites), `engine/soil.ts#nitrateLeachingKgHa/#runoffForField`,
    `engine/fertilizer.ts`, `engine/input-market.ts#placeInputOrder/#deliverDueInputOrders/#cancelInputOrder`,
    `engine/market-system.ts` (morning delivery caller), `engine/manure-storage.ts#applyFinishedCompost`,
    `engine/crop-completion.ts#applyPlantCompletion` (prepaid path),
    `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`,
    `engine/state/invariants.ts#assertStateInvariants`,
    `engine/state/invariants-extra.ts` (amendment checks), `engine/state/foundation-seams.ts`.
  - Tools/dispatcher: `tools/registry/soil-amendments.ts#soilAmendmentToolEntries`,
    `tools/registry/inputs.ts#inputsToolEntries`, `tools/registry.ts#TOOL_REGISTRY/#fallbackInputSchema/#mutationToolArgKeys/#REQUIRED_TOOL_ARGS/#availableToolsForState/#providerVisibleTools/#exportToolSchemas`,
    `tools/input-schema-fallbacks.ts#fallbackArgKeysFor/#COMMON_TOOL_ARG_KEYS`,
    `tools/registry-types.ts#toolStatusForCode/#TOOL_ARG_ALIASES`,
    `tools/tool-codes.ts#TOOL_RESULT_CODES/#DOMAIN_REJECTION_CODES/#isKnownToolCode`,
    `runner/dispatcher.ts#invokeToolCore` (unregistered-code branch),
    `providers/session.ts#runProviderDay` (harness-error terminal gate).
  - Observation: `engine/observe-views.ts#soilAmendmentAlerts` (alert consumption),
    `engine/observe.ts#buildObservation`.
  - Peripheral (checked, not on the compost path): `engine/varieties.ts#varietiesForCrop/#rankVarieties`,
    `catalog/seed-populations.ts#seedRateSeedsPerAcre/#seedPopulationForCrop`.
- Prior report in the same folder read as **historical lead only**; no prior status was carried as open
  without current source confirmation.

## Configuration used for evidence

Seed `1` (declared, not re-probed), ruleset `realism_v1`, canonical `standard` opening, 365-day horizon.
Material claims are labelled `source-verified`; committed artifacts (if referenced) are dated only.

## Not done (per operator constraint)

- No `bun test`, `npm test`, check chain, CI or harness execution.
- No live model provider / LLM API.
- **No fixed-seed dispatcher probe** (no explicit authorization). Runtime behavior was **not re-probed**;
  a source-only audit can establish defects/impossibilities but cannot claim runtime success.
- No source, test, catalog, config or `lat.md/` file modified.

## Result summary

Overall **Partially functional**. Technical support: source-live engine loop with two High gaps
(unregistered `OUT_OF_WINDOW` → harness error; `apply_soil_amendment` provider schema omits `fieldId`).
Economic viability: **not established / not verifiable**. Findings F-01..F-07 in
[findings-and-fixes.md](findings-and-fixes.md).
