# Verification - greenhouse / protected high-value crop farmer

## What this report is

A source-first, agent-readiness audit of one narrow strategy: a protected-cultivation specialist running a 365-day season through the public tool surface. It records technical support and economic viability separately. It makes no runtime claim.

## Inputs and constraints

- **Instructions:** the spawning task named `/tmp/opencode/audit-run-instructions.md`, but that file was absent. The audit was executed from `prompts/scenario-prompts/07-greenhouse-specialty-crop-farmer.md`, which carries the full instruction set, plus the v6 report conventions.
- **No tests run:** `bun test`, the full `check` chain, and any live model provider were deliberately not run.
- **No dispatcher probe:** no fixed-seed public-dispatcher probe was run (no explicit operator authorization). Every claim is `source-verified` or `committed-artifact`; none is `runtime-probed`.
- **No source changes:** `src/`, `tests/`, catalogs, configuration and `lat.md/` were only read.
- **No historical claims:** no prior v6 greenhouse report was used to establish status. Ids from the scenario notes are cross-referenced only as carried items (GRH-01 -> GHV6-17, GRH-06 -> GHV6-16); the fixed halves GRH-03 (status disease factor) and GRH-05 (`transplantAlerts`) were verified as present and are not re-reported.

## Documents read

Every non-test Markdown file directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`):

`agent-memory`, `api-barrels`, `architecture`, `catalog-domains`, `catalog-loaders`, `catalog`, `cli-and-operations`, `cli-commands`, `community-welfare`, `core-primitives`, `crop-operations`, `crops`, `design-decisions`, `engine-support`, `enterprise-economics`, `environmental-systems`, `error-model`, `events-markets`, `finance-night`, `finance`, `flowers`, `glossary`, `information-programs`, `invariants`, `land-water`, `lat`, `livestock-systems`, `livestock`, `machinery-labor`, `marketing-channels`, `nutrient-herd-detail`, `operator-dashboard`, `persistence-formats`, `persistence`, `precision-agronomy`, `provenance-integrity`, `providers`, `public-api`, `runner-internals`, `runner-scripts`, `scheduler`, `scoring`, `scripts-and-tooling`, `season-workflows`, `simulation`, `spatial-internals`, `spatial-realism`, `state-model`, `state-seams`, `testing`, `tool-catalog`, `tool-domains`, `tool-plumbing`, `tools`, `validity-evidence`, `validity`, `weather`, `web-client`.

Plus root `README.md` and `CHANGELOG.md`.

## Source symbols re-derived

| Stage | Symbols traced |
| --- | --- |
| Registry / dispatch | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`, `#fallbackInputSchema`, `#mutationToolArgKeys`, `#readToolArgKeys`; `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`; `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `#unsupportedToolArgs`; `src/farmbench/runner/dispatcher.ts#invokeToolCore` |
| Stage 1 | `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries`; `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`; `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactorForDay`; `src/farmbench/engine/transplants.ts#transplantAlerts`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-views.ts#buildObservationTail` |
| Stage 2 | `src/farmbench/engine/protected-cultivation.ts#PROTECTED_STRUCTURES`, `#buildProtectedStructure`, `#protectedYieldFactor`, `#frostBufferC`, `#protectedCoverAcres`, `#advanceProtectedNight`, `#clearProtectedStructureSeams`; `src/farmbench/engine/greenhouse-climate.ts#enableGreenhouseClimate`, `#setGreenhouseClimate`, `#advanceGreenhouseNight`, `#serviceGreenhouseClimate`, `#chargeGreenhouseEnergy`, `#chargeGreenhouseEnergyOrNotice`; `src/farmbench/engine/automation.ts#runNightAutomations`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, `#createLaborSystem`; `src/farmbench/engine/agronomy.ts#createAgronomySystem`; `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight`; `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`; `src/farmbench/engine/state/invariants-extra.ts#assertGreenhouseState` |
| Stage 3 | `src/farmbench/engine/transplants.ts#raiseTransplants`, `#useTransplantBatch`, `#advanceTransplantNight`, `#restoreTransplantBatchAfterAbandonedPlanting`, `#MAX_TRANSPLANT_CELLS`; `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `#createZonedPlantingWorkOrder`, `#seedPopulationOutcome`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `#applyPlantCompletion`; `src/farmbench/engine/yield.ts#establishmentBonusPct` |
| Stage 4 | `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES`, `#beneficialTargetsCrop`, `#releaseBeneficials`, `#cropRelevantBeneficialSuppression`; `src/farmbench/engine/pests.ts#PEST_PROFILES`; `src/farmbench/engine/greenhouse-climate.ts#scoutGreenhouse`, `#releaseGreenhouseBeneficials`; `src/farmbench/engine/agronomy.ts#fieldPestSuppression`; `src/farmbench/engine/work-windows.ts#workWindowGate`; `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`; `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` |
| Stage 5 | `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES`, `#buildPostharvestLine`, `#processHarvestLot`, `#postharvestProduceGrade`, `#advancePostharvestNight`, `#disposeExpiredGradedLot`, `#decommissionPostharvestLine`; `src/farmbench/engine/value-added-processing.ts#gradedLotSaleGate`, `#gradedLotSettlementBlock`, `#decommissionProcessingLine`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/tools/registry/structures.ts#structureInUse`; `src/farmbench/engine/observe-alerts.ts#postharvestAlerts` |
| Stage 6 | `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`; `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract`, `#specialtyMarketToolEntries`; `src/farmbench/engine/direct-channels.ts#directSalePriceCents`; `src/farmbench/engine/certifications.ts#certificationPremiumPct`, `#resolveCertificationSale`; `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`; `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#collectRawSums` |

## Evidence counts

| Class | Where |
| --- | --- |
| source-verified | All mechanism, schema, caller, gate and arithmetic claims in the six stage documents and in findings GHV6-01 through GHV6-27 |
| committed-artifact | `docs/reference/scripted-year-baseline.json` (3 scripted attempts + 120 lens counterfactuals), `src/farmbench/catalog/data/**` crop, market and certification rows, `tests/unit/tool-schema-parity.test.ts` |
| runtime-probed | none |
| historical | none |

## How to re-check

```sh
# 1. Provider schema facts (static read of the live registry)
bun -e "import { exportToolSchemas } from './src/farmbench/tools/registry.ts';
for (const s of exportToolSchemas()) if (['manage_greenhouse','sell_direct','sell_spot','sign_marketing_contract'].includes(s.name))
  console.log(s.name, Object.keys(s.inputSchema.properties));"

# 2. Season-extension caller (should print only the profile definition)
rg -n "seasonExtensionDays" src/

# 3. Night energy order and double charge
rg -n "advanceProtectedNight|advanceGreenhouseNight" src/farmbench/engine/
rg -n "CANONICAL_SYSTEM_ORDER" -A 20 src/farmbench/engine/tick.ts

# 4. Transplant population arithmetic
bun -e "import { seedRateSeedsPerAcre } from './src/farmbench/catalog/seed-populations.ts';
const rates = { pumpkin:{quantity:1.5,unit:'lb/ac'}, dry_bean:{quantity:105000,unit:'seeds/ac'}, potato:{quantity:2200,unit:'lb/ac'}, sugar_beet:{quantity:55000,unit:'seeds/ac'}, cut_flowers:{quantity:45000,unit:'seeds/ac'}, sunflower_flowers:{quantity:18000,unit:'seeds/ac'} };
for (const [c,r] of Object.entries(rates)) { const p = seedRateSeedsPerAcre(c,r); console.log(c, 'min cells 40ac', Math.ceil(p*40*0.2)); }"

# 5. Beneficial crop compatibility
bun -e "import { cropRelevantPestIds } from './src/farmbench/engine/beneficials.ts';
for (const c of ['pumpkin','potato','dry_bean','sugar_beet','cut_flowers','sunflower_flowers']) console.log(c, cropRelevantPestIds(c));"

# 6. Decommission registration
bun -e "import { listTools } from './src/farmbench/tools/registry.ts';
console.log(listTools().filter(t => t.name.includes('decommission')).map(t => t.name));"

# 7. Specialty gate parity
rg -n "gradedLotSaleGate|flowerCoolingGate|lotConsumptionBlock|cropShareReservedQuantity" src/farmbench/tools/registry/markets-specialty.ts src/farmbench/tools/registry/market-channels.ts
```

## What would falsify this report

Each of these would overturn a finding; none was observed in current source:

- a live caller of `seasonExtensionDays` outside the profile definition (would overturn GHV6-04's season-extension half);
- a `protectedYieldFactor` application outside the `[0,1]` clamp (GHV6-04);
- a scoping of the frost/yield effects by `coveredAcres` (GHV6-05);
- a registered `decommission_postharvest_line`/`decommission_processing_line` tool (GHV6-07);
- a specialty settlement path calling `gradedLotSaleGate`, `flowerCoolingGate` or `lotConsumptionBlock` (GHV6-08);
- a certification formula without `acres / saleUnits` or with an annual cap (GHV6-09);
- a sale outlet that pays a graded post-harvest lot above its market quote (GHV6-06);
- a beneficial profile targeting a pest guild of pumpkin, potato, dry bean, sugar beet, cut flowers or sunflower flowers (GHV6-03);
- a transplant hand-off that succeeds with 20,000 cells on a 40-acre field for any transplant crop (GHV6-02);
- a provider schema that already contains `fieldId` on `manage_greenhouse` or `quantity` on `sell_direct`/`sell_spot` (GHV6-01);
- a fixed-seed protected-cultivation artifact showing capital and energy repayment (would replace "not established" with a measured economic result - GHV6-17).

## Residual uncertainty

- Nothing here proves that a full 365-day run terminates without a harness fault: no run was executed. The one source-level harness-fault path found is the unprotected 21st protected structure (GHV6-13).
- Catalog magnitudes for the protected profiles, flower prices and post-harvest bands are provisional estimates (source register confidence low), so the economic arithmetic is illustrative, not calibrated.
- Seed `gh-persona-7` was recorded but not dispatched; a future probe must record whether its outcome differs from the committed generic baseline.
