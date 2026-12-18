# Verification — biochar

## Read (design intent)

- Prompt read in full: `prompts/plan-prompt/input-05-biochar.md`.
- Root `README.md` and `CHANGELOG.md` (remediation entry at line 180).
- `lat.md/` non-test Markdown survey: the focused docs named in the prompt were
  read directly (`crops.md`, `catalog-domains.md`, `enterprise-economics.md`,
  `land-water.md`, `nutrient-herd-detail.md`, `finance-night.md`, `scoring.md`,
  `tool-catalog.md`, `tool-domains.md`, `tools.md`), and the remaining non-test
  `lat.md/*.md` files were full-text searched for `biochar`/`soil amendment`.
  The only substantive design section is `lat.md/crops.md#Soil amendments and
  biologicals` (lines 134–140); supporting mentions were read in
  `crop-operations.md`, `environmental-systems.md`, `invariants.md`,
  `tool-catalog.md`, `tools.md`, `state-seams.md`, `marketing-channels.md`,
  `runner-scripts.md`, `web-client.md`. `lat.md/tests/**` and `lat.md/.cache/**`
  were excluded. `plans/` and `deferred/` were not used for status.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` treated as
  the implementation map.

## Read (current source, source-verified)

- Catalog: `catalog/products.ts#ProductCatalogSchema/#InputProductSchema/#loadProductCatalog`,
  `catalog/data/products/soil_amendment.json#biochar`.
- Engine: `engine/soil-amendments.ts` (profiles, `applySoilAmendment`,
  duration/active/alerts/uptake/water), `engine/crop-nutrients.ts#amendmentNitrogenCreditPerTick`,
  `engine/agronomy.ts` (uptake 1844, water 2015), `engine/soil.ts#nitrateLeachingKgHa/#coverFractionForField`,
  `engine/input-market.ts#placeInputOrder/#deliverDueInputOrders`, `engine/market-system.ts:987`,
  `engine/tick.ts#runTick/#CANONICAL_SYSTEM_ORDER`, `engine/ledger.ts#postLedgerEntry`,
  `engine/scoring.ts#scoreFarmRun`, `engine/state/invariants-extra.ts:514–529`,
  `engine/observe-alerts.ts#amendmentProfile`, `engine/observe-views.ts:5079`.
- Tools/plumbing: `tools/registry/soil-amendments.ts#soilAmendmentToolEntries`,
  `tools/registry/inputs.ts#inputsToolEntries`, `tools/registry.ts#TOOL_REGISTRY/
  #TOOL_BY_NAME/#providerVisibleTools/#availableToolsForState/#exportToolSchemas`,
  `tools/tool-codes.ts`, `tools/registry-types.ts#isToolAvailableInPhase`,
  `tools/input-schema-fallbacks.ts`, `runner/tool-validation.ts#validateToolArgs/
  #unsupportedToolArgs`, `runner/dispatcher.ts#envelope/#invokeToolCore`.
- Persona config symbols confirmed: `engine/run-config.ts` / `runner/difficulty.ts`
  (`realism_v1`), `runner/scenario-library.ts` (`standard`), `core/calendar.ts`
  (365 days, 4 phases).

## Configuration recorded

Fixed seed `1` (declared), ruleset `realism_v1`, canonical opening `standard`,
365-day / 1,460-tick horizon. No seed-dependent arithmetic claimed beyond
catalog-price arithmetic.

## Not done

- No `bun test`, check chain, or CI.
- No live model provider / LLM API.
- No fixed-seed dispatcher probe (no operator authorization) — runtime behavior
  was **not re-probed**; all findings are source-derived. A source-only audit can
  establish a defect or an impossibility, but not runtime success.

## Evidence classes used

`source-verified` for every current claim; `historical` only for the prior report
read as a lead. No `runtime-probed` or `committed-artifact` claim is made; dated
artifacts were not treated as proof of today's behavior.

## Result

Overall **Partially functional**; technical support partially functional (core
effect source-live; B-1/B-2/B-8/B-9 open); economic viability **Not verifiable**
(B-3). Findings: High 1, Medium 1, Low 4. See
[findings-and-fixes.md](findings-and-fixes.md) and the stage documents.
