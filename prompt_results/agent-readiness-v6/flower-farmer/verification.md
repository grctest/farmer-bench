# Verification — cut-flower farmer

**Audit config:** seed `1` (recorded, **not executed**), ruleset `realism_v1`, opening scenario `standard`, horizon 365 days / 1,460 ticks. Runtime behavior **not re-probed**.

## Constraints honored

- No `bun test`, `npm test`, check chain, CI check, or test harness was run.
- No fixed-seed dispatcher probe was run (no explicit operator authorization); runtime behavior is marked **not re-probed** and no `runtime-probed` claim is made.
- No live model provider / LLM API was invoked.
- No subagents or nested helper agents were spawned; all work was done in this single session.
- No source, test, catalog, config or `lat.md` file was modified. Only the eleven report Markdown files under `prompt_results/agent-readiness-v6/flower-farmer/` were written.
- Schema/key surface checks were performed by reading static source and static JSON data and by re-implementing the registry's string filters in a local read-only script — no module was imported/executed and no dispatcher was called.

## Design docs read (non-test, directly under `lat.md/`)

All 57 non-test Markdown files directly under `lat.md/` were enumerated; `lat.md/tests/**` and `lat.md/.cache/**` were excluded. Focus docs read in full or in their flower-relevant sections:

`flowers.md` (full), `crops.md`, `crop-operations.md`, `catalog-domains.md`, `enterprise-economics.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `machinery-labor.md`, `weather.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `scheduler.md`, `invariants.md`, `scoring.md`, `state-seams.md`, `lat.md`, `provenance-integrity.md`, `run-config` references via `simulation.md`/`season-workflows.md`, plus root `README.md` and `CHANGELOG.md`. `lat.md/lat.md` and `lat.md/provenance-integrity.md` were treated as implementation leads only; every material status was re-derived from `src/farmbench`.

## Source symbols re-derived from current code

| Area | Symbols checked (current owner) |
| --- | --- |
| Registry / dispatcher | `tools/registry.ts#TOOL_REGISTRY` (844), `#providerVisibleTools` (968), `#exportToolSchemas` (1157), `#availableToolsForState` (1054), `#toolsForPhase` (1037), `#fallbackInputSchema` (435), `#mutationToolArgKeys` (392), `#readToolArgKeys` (346), `#REQUIRED_TOOL_ARGS` (491), `#withRequiredArgs` (738), `#canonicalizeProviderSchema` (468); `runner/tool-validation.ts#validateToolArgs` (252); `tools/registry-types.ts#normalizeToolArgKeys` (354); `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` (297), `#COMMON_TOOL_ARG_KEYS` (1199), `#ALL_TOOL_ARG_KEYS` (1168), `#REJECTED_PRICE_ARG_KEYS` (752); `runner/dispatcher.ts#invokeTool` (944); `providers/ollama.ts:116`, `providers/opencode.ts:253`, `providers/prompt.ts#providerToolsForSession:1073` |
| Identity / establishment | `catalog/schemas.ts#CROP_IDS` (44), `#FLOWER_CROP_IDS` (69); `engine/flower-contract.ts` (full); `engine/varieties.ts#varietiesForCrop` (190); `catalog/seed-populations.ts#seedRateSeedsPerAcre` (203); `engine/transplants.ts#TRANSPLANT_CROPS` (18,51,59); `tools/registry-work-order-planting.ts#createPlantingWorkOrder`; `engine/crop-completion.ts#applyCropWorkOrderCompletion` (flower plan at 1158); `engine/phenology.ts#createCropStand` (442) |
| Bloom / repeated cut | `engine/phenology.ts#stageForGdd` (534), `#FLOWERING_GDD_FRACTION` (198), `#stageForStandGdd` (650), `#flowerStandHarvestReady` (402), `#flowerCutCycleForYear` (381); `engine/crop-zones.ts#floweringHeatGroup` (1744), `#assertFlowerCutRolloverReplay` (1148); `engine/timing-curves.ts#FLOWERING_HEAT_RULES` (585,657,666); `engine/yield.ts#yieldPotential`/`#harvestedYield` (via crop-completion 1109-1115); `engine/scheduler/index.ts#runScheduler`; `engine/labor-system.ts#createLaborSystem` (Night caller 534-535); `engine/labor.ts#postFlowerCutLabour` (253), `#flowerCutHoursValueFactor` (207) |
| Grading / cooling | `engine/postharvest.ts#POSTHARVEST_LINES` (91), `#buildPostharvestLine` (367), `#processHarvestLot` (500), `#advancePostharvestNight` (739), `#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` (199); `engine/value-added-processing.ts#gradedLotSaleGate` (481), `#gradedLotExpired` (446); `engine/storage-logistics.ts#consumeInventoryQuantity` (873); `tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (76,106,137) |
| Sale parity | `tools/registry/market-channels.ts#marketChannelsToolEntries` (`sell_direct` 466, `get_market_standing` 442), `tools/registry/markets.ts#marketsToolEntries`; `engine/market-sale-paths.ts#settledLotPriceCents` (476, cap 694-698); `engine/direct-channels.ts#directCapacityRemaining` (110), `#directSalePriceCents` (96), `#channelSaleUnit` (37); `engine/buyer-standing.ts#buyerStandingBlock` (222); `engine/food-safety.ts#traceabilityComplete`; `engine/flower-enterprise.ts#settleFloristDemand` (470), `#flowerDemandHeadroom` (447), `#disposeFlowerLot` (680) |
| Observation / durability | `tools/registry/observability.ts#observabilityToolEntries` (`get_field_status` 498, flower lots 342-394); `engine/observe.ts#buildObservation` (4013); `engine/observe-alerts.ts#domainObservationAlerts` (3003), `#scheduledDeadline`; `engine/ledger.ts#postLedgerEntry` (150); `engine/scoring.ts#scoreFarmRun` (1291), `#computeNav` (1032), `#NavBreakdown` (63), `#NAV_BUCKET_BASES` (122), `#NAV_BUCKET_PRODUCERS` (193), `#computeDetailedNav` (1922); `engine/state/nav.ts#detailedNavSync` (84); `engine/state/invariants.ts#assertStateInvariants` (127, flower 1141-1174); `engine/state/invariants-extra.ts#assertHistoryAndGradedLots` (2318, flower seams 3215-3275) |

## Caller search (helpers with no live caller would have been reported as absent)

Confirmed live callers: `settleFloristDemand`/`flowerEnterpriseBudget`/`flowerEnterpriseObservation`/`flowerDemandHeadroom` ← `tools/registry/diversification.ts:578,592,609,626`; `disposeFlowerLot` ← `registry/value-added-processing.ts:73`, `registry/community.ts:256`, `registry/market-channels.ts:239`; `buildFlowerCoolerStructure` ← `registry/structures.ts:408`; `flowerCoolerCapacityGate`/`flowerCoolingGate` ← `registry/storage.ts:1792,1803`, `registry/market-channels.ts:800`, `engine/observe-alerts.ts:2669,2687`, `engine/crop-completion.ts:1459`; `applyFlowerHarvestCompletion` ← `crop-completion-harvest.ts:638`; `harvestGradeForCrop` ← `crop-completion-harvest.ts:1456` (grain path); `evaluateFlowerQuality`/`advanceFlowerQuality` ← `crop-quality.ts:921,1308`; `advanceFlowerEnterpriseNight`/`advancePostharvestNight` ← `labor-system.ts:534,535`; `flowerHarvestReady` ← `phenology.ts:410`; `flowerEnterpriseView` ← `observe-views.ts:5342,6050`. No orphaned flower helper was found among the audited symbols.

## Evidence-class discipline

- **source-verified**: every registry entry, handler, engine mutation, Night caller, invariant and schema/key computation in this report.
- **committed-artifact**: catalog JSON (`cut_flowers.json`, `sunflower_flowers.json`, `markets.json`, `seed.json`, `varieties.json`, `grain-handling.json`), `lat.md` docs, and the dated `docs/reference/scripted-year-baseline.json` anchor — used as context only, not as proof of today's behavior.
- **historical**: prior audit IDs AUD-01, AUD-02 heat half, FF-03, FF-04, AUD-03, HI-04, FF-05 — used as leads; resolved items re-verified against source, FF-05 confirmed open at its current owner.
- **runtime-probed**: none.

## What would falsify this report

- **FF-06:** if a provider actually passes `inputSchema` keys beyond `tool.inputSchema` (e.g., a compensating cheat sheet or a hand-written schema added at runtime) so a schema-conforming agent can supply `crop`/`quantity`/`lotId`, the finding is void. Evidence to check: `providers/*` parameter construction and the exported `inputSchema` for the three tools.
- **FF-07:** if `settledLotPriceCents` is changed so flower lots use `bookValueIsCostBasisOnly = true` (payable = full grade-adjusted channel quote), or if flower lot book value per bunch is raised above the grade-adjusted florist quote by a state-derived factor, the premium becomes realizable and the finding is void.
- **FF-05:** if `NavBreakdown`/`NAV_BUCKET_PRODUCERS`/`computeDetailedNav` gain a flower bucket that reconciles to the total, the finding is resolved.
- **Stage verdicts:** an authorized fixed-seed 365-day run could move a "partially functional" stage to "fully functional" or establish persona profitability; this source-only audit deliberately does not claim that. Conversely, a runtime crash or state invariant failure on a correct flower path would downgrade a "fully functional" stage.
