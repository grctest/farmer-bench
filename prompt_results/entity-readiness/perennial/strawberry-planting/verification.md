# Verification record - Strawberry planting (`strawberry`)

Persona/frame (analytical, not a runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening, horizon **365 days / 1 crop year** (a 730-day second year is assessed only by source arithmetic). Runtime **not re-probed**: no dispatcher probe, `bun test`, check chain or live model provider was run. Evidence labels: **source-verified** from current `src/`; **committed-artifact** from dated docs/CHANGELOG; **historical** only as prior context, never as current status.

## Symbols checked by direct read

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| PERENNIAL_PROFILES / training factors / history bound | src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES; src/farmbench/engine/perennial-blocks.ts#TRAINING_SYSTEMS / #TRAINING_SYSTEM_FACTORS | source-verified | read in full |
| establish / prune / thin / applyBlockWork | src/farmbench/engine/perennial-blocks.ts#establishBlock:216-294; src/farmbench/engine/perennial-blocks.ts#pruneBlock:297-335; src/farmbench/engine/perennial-blocks.ts#thinFruit:338-381; src/farmbench/engine/perennial-blocks.ts#applyBlockWork:384-417 | source-verified | read in full |
| harvest / sale / remove / factor / alerts | src/farmbench/engine/perennial-blocks.ts#harvestBlock:463-548; src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot:555-645; src/farmbench/engine/perennial-blocks.ts#removeBlock:648-710; src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor:713-745; src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts:818-880 | source-verified | read in full |
| tool registry + provider plumbing | src/farmbench/tools/registry/perennial-blocks.ts:117-555; src/farmbench/tools/registry.ts#TOOL_REGISTRY:578-632, #uniqueness:635-644, #availableToolsForState:714-733, #providerVisibleTools:736-738, #exportToolSchemas:802-830; src/farmbench/runner/dispatcher.ts#invokeTool:832; tool-validation.ts#validateToolArgs:39; tools/registry-types.ts#normalizeToolArgKeys:325 | source-verified | read |
| catalog exclusion / provisional register | src/farmbench/catalog/schemas.ts#CROP_IDS:43-61; src/farmbench/catalog/provisional.ts:900-908; source-register.ts:1346-1357 | source-verified | read |
| NAV / wear / lien / spot outlet / invariants | src/farmbench/engine/scoring.ts#structureNavBasisCents:276-298 / #computeNav:559-565; src/farmbench/engine/finance/household-night.ts#structuresWearNight:14-32; machinery.ts#applyStructureConditionWrite:433-445; src/farmbench/engine/lender.ts#lienSaleGuard:661-669; src/farmbench/engine/markets.ts#sellSpotLot:794-856; src/farmbench/engine/state/invariants-extra.ts:447-464 | source-verified | read |
| settlement consumer in agronomy / observation | src/farmbench/engine/agronomy.ts:1272; src/farmbench/tools/registry/observability.ts:507-516; src/farmbench/engine/observe-views.ts:2876; observe-alerts.ts:2077 | source-verified | caller grep + read |

## Non-claims

- No `bun test`, full check chain, dispatcher probe or live model provider was run; all results are source-verified or committed-artifact.
- Committed artifacts and prior audit folders are dated evidence only and were not used to establish current status.
- No source, test, config, catalog, golden artifact, `lat.md/` file or other audit folder was modified.
- No fixed-seed profitability figure is claimed; economics are reported separately from technical support.
