# Verification — lime

## Scope and configuration

- Prompt executed in full: `prompts/plan-prompt/input-03-lime.md`.
- Persona record declared: seed `1` (fixed), ruleset `realism_v1`, canonical opening
  `standard`, 365-day horizon / 1,460 ticks. No evidence from an executed run is claimed.
- Evidence classes: **source-verified** (current `src/`), **committed-artifact**
  (checked-in `docs/reference/tools/*.json`, `docs/reference/scripted-year-baseline.json`),
  **historical** (prior report in this folder, treated as leads only), and
  **runtime-probed: none**.

## Read (current implementation and intended design)

- `lat.md/` non-test Markdown directly under the folder, with focused full reads of
  `crops.md`, `catalog-domains.md`, `enterprise-economics.md`, `land-water.md`,
  `nutrient-herd-detail.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`,
  `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `web-client.md`,
  `machinery-labor.md`, `precision-agronomy.md`, `crop-operations.md`; plus root
  `README.md` and `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were not used
  to establish current status. `plans/`/`deferred/` were not read.
- Source anchors verified by direct read:
  - `catalog/data/products/soil_amendment.json`, `catalog/products.ts`,
    `catalog/schemas.ts` (CROP_IDS), `catalog/seed-populations.ts`,
    `engine/varieties.ts`.
  - `engine/soil.ts#applyLime/#phQualityFactor/#applyNutrients`,
    `engine/fertilizer.ts#isFertilizerProductId/#fertilizerNutrientApplication`,
    `engine/soil-amendments.ts#AMENDMENT_PROFILES/#applySoilAmendment`,
    `engine/soil-grading.ts#limeStaleStatus/#LIME_STALE_*`,
    `engine/soil-variable-rate.ts#limeRecommendationTonsPerAcre`,
    `engine/spatial-nutrients-spray-health.ts#applyLimeToZones`.
  - `tools/registry-work-order-lime.ts#createLimeWorkOrder/#createLimeVraWorkOrders`,
    `tools/registry/field-work.ts#apply_lime`, `tools/registry.ts#TOOL_BY_NAME/
    #availableToolsForState/#providerVisibleTools`, `tools/tool-codes.ts`,
    `tools/registry-types.ts#toolStatusForCode`, `runner/dispatcher.ts#envelope`,
    `runner/tool-validation.ts#validateToolArgs`.
  - `engine/crop-operations.ts#applyLimeWorkOrder/#applyFieldOperationCompletion`,
    `engine/crop-completion.ts:1763`, `engine/scheduler/zone-commit.ts`,
    `engine/scheduler/machine-capability.ts`, `engine/input-market.ts#placeInputOrder/
    #deliverDueInputOrders`, `engine/market-system.ts:987`.
  - `engine/tick.ts#runTick`, `engine/ledger.ts#postLedgerEntry`,
    `engine/scoring.ts#scoreFarmRun/#computeNav/#collectRawSums`,
    `engine/state/invariants.ts#assertStateInvariants`,
    `engine/state/invariants-foundation.ts`, `engine/state/foundation-seams.ts`.
  - `engine/observe.ts`, `engine/observe-alerts.ts#fieldDecisionProjection`,
    `tools/registry/observability.ts`, `tools/registry/w3-read-tools.ts#recommend_lime`.
- Committed artifacts consulted (not re-executed): `docs/reference/tools/field-work-7.json`,
  `docs/reference/tools/observe-2.json`, `docs/reference/scripted-year-baseline.json`.
- Tests were **read** only for intent (`tests/unit/engine/lime-advice-observation.test.ts`,
  `tests/unit/engine/enh-slice-19b.test.ts`,
  `tests/unit/entity-readiness/equipment-lime-capable-spreader.test.ts`); none were run.

## Not done

- No `bun test`, `npm test`, check chain, CI, lint or build command was run.
- No fixed-seed dispatcher probe (no operator authorization); runtime behavior was not
  re-probed. No live model provider / LLM API was invoked.
- No source, test, catalog, config or `lat.md/` file was modified. Report files were
  written only to `prompt_results/entity-readiness/inputs/lime/`.

## What the source establishes vs what it cannot

- **Established (source-verified):** catalog identity and price authority; one exposed
  `apply_lime` registration with closed schema and required aliases; purchase/delivery
  balanced postings with integer `t` units and a live morning caller; spreader-kit,
  hopper-load and pH-ceiling gates with registered rejection codes; pH mutation by
  `applyLime` at settlement and a live till-incorporation path; staleness and advisory
  reads; balanced application ledger; invariant coverage across `runTick`; NAV inclusion
  of inventory/prepaid/soil-quality once each.
- **Not established by source alone:** that any specific dispatcher call succeeds on a
  fixed seed, that a 365-day lime payback is positive, or that a second-season run is
  fault-free at runtime. These are reported as technical support verified / economics
  not verifiable, not as runtime success.

## Result

Overall **Partially functional**. Technical support: source-live with one Medium and
five Low findings (see `findings-and-fixes.md`); economics: **not verifiable / not
established**. Prior L-8 and L-2 are resolved in current source; prior L-1 is reframed.
