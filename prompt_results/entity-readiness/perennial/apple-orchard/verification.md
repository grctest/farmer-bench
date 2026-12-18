# Verification — apple orchard block

## What was read (source-first)

- Prompt read in full: `prompts/plan-prompt/perennial-01-apple-orchard.md`.
- Design docs: all non-test Markdown directly under `lat.md/` (exclude `lat.md/tests/**`, `lat.md/.cache/**`), with focused reading of `crops.md`, `land-water.md`, `crop-operations.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `scoring.md`, `invariants.md`, `error-model.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `scheduler.md`, `state-model.md`, plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish status.
- Engine source: `engine/perennial-blocks.ts` (full), `engine/agronomy.ts` (call sites), `engine/scoring.ts` (`structureNavBasisCents`, `structureWriteDownCents`, `navCore`, `assembleNav`, `computeNav`, `FORCED_LIQUIDATION_HAIRCUTS`), `engine/lender.ts#lienSaleGuard`, `engine/machinery.ts#applyStructureConditionWrite`, `engine/infrastructure-assets.ts#applyStructureWeatherDamage`, `engine/finance/structure-wear-night.ts`, `engine/observe-views.ts`, `engine/observe-alerts.ts`, `engine/state/invariants-extra.ts`, `catalog/schemas.ts#CROP_IDS/isCatalogCropId`, `catalog/provisional.ts`, `catalog/source-register.ts`.
- Tool source: `tools/registry.ts` (`TOOL_REGISTRY`, `TOOL_BY_NAME`, `providerVisibleTools`, `availableToolsForState`, `exportToolSchemas`), `tools/registry/perennial-blocks.ts` (all 9 entries), `tools/registry-types.ts#TOOL_ARG_ALIASES/normalizeToolArgKeys`, `tools/input-schema-fallbacks.ts`, `runner/dispatcher.ts#invokeTool/#invokeToolCore`, `runner/tool-validation.ts`, `engine/run-config.ts`, `tools/registry-work-order-planting.ts`.
- Prior report in the target folder was read as a **historical lead only** and not used to establish current status.

## Symbol / caller checks performed

- `perennialBlockToolEntries` is spread exactly once into `TOOL_REGISTRY` (`tools/registry.ts:89,159`); duplicate names throw at construction (`:908-917`); all 9 entries are admitted (no `placeholder`/`agentSafe:false`), 6 mutations phase `M/A/E`, 3 reads phase `*`.
- `perennialBlockAlerts` has live callers in `observe-views.ts:5049` (observation alert fan-in) and `tools/registry/perennial-blocks.ts:698` (`get_perennial_status`); `perennialBlockView` has live callers in `observe-alerts.ts:3904` (field observation) and `observability.ts:581` (`get_field_status`).
- `perennialBlockFactor` has live callers in `perennial-blocks.ts#harvestBlock:1004` (settlement) and `agronomy.ts:1845` (stand-bearing fields, unreachable for a pure block); `perennialQualityFactorForField` exposes it to `get_field_status`.
- `lienSaleGuard` is called by both `sellPerennialFruitLot` and `removeBlock`; refused-fruit outlets (`community.ts#disposeRefusedLotForDonation`, `value-added-processing.ts`, `market-channels.ts#disposeRefusedLotForForcedSale`) route through `disposePerennialFruitLot` and apply the same lien check (`:715`).
- `CROP_IDS` (17 ids) excludes `apple`; `isCatalogCropId` is the closed annual-path guard. Provisional strawberry tag is registered in `catalog/provisional.ts:893` and `catalog/source-register.ts:1425,1608`.
- Dispatcher order verified: shape → `normalizeToolArgKeys` → `validateToolArgs` → handler → idempotency/round budget; `lot_id→lotId`, `crop_id→cropId`, `field_id→fieldId` aliases admitted.

## Configuration declared for any evidence used

Seed `1` (declared, not executed); ruleset `realism_v1`; opening `standard`; horizon 365 days / 1 crop year. No committed artifact was treated as proof of current behavior.

## Not done (operator constraints)

- No `bun test`, `npm test`, check chain, CI check or test harness.
- No live model provider / LLM API call.
- No fixed-seed dispatcher probe (no explicit authorization); **runtime behavior was not re-probed**. All findings come from static file/symbol evidence and source-derived arithmetic.
- No source, test, catalog, config or `lat.md/` file was modified.

## Result

Overall **Partially functional**. Technical support is fully functional for the reachable 365-day portion; `harvestBlock`/`sellPerennialFruitLot` are implemented but unreachable for `apple` in one run (PA-01, High). Economic viability is **not verifiable** from source alone (PA-04, Low). PA-02 and PA-03 from the prior audit are resolved in current source; P-01–P-04 and frost/chilling authority items are verified resolved.
