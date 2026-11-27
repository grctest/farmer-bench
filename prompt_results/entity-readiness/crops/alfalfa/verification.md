# Verification record — `alfalfa` audit

## Method

- Prompt: `plan-prompt/crops-14-alfalfa.md` (read in full).
- Design docs read: all non-test `lat.md/*.md` focus set (agent-readiness, remediation-state, code-quality-improvements, tool-catalog, tool-plumbing, tools, navigation, crops, crop-operations, land-water, weather, nutrient-herd-detail, scheduler, machinery-labor, marketing-channels, events-markets, finance, tool-domains) plus root `README.md` and `CHANGELOG.md`. `lat search` returned no results (no API key); `lat locate`/direct reads were used instead. `plans/`, `deferred/` and earlier audit folders were not used to establish status.
- **SOURCE-FIRST:** findings were derived from current `src/` before any prior-audit material was considered; no prior audit content was copied.
- No web/network. No source, test, catalog, config or `lat.md/` file was modified. No sibling entity folder was touched.

## Persona recorded

Seed `1`; ruleset `standard`; opening scenario = shipped default opening from `engine/facade.ts#createRun`; horizon = 365 days / 4 phases / 1460 ticks; multi-year reads for the perennial stand limited to source (no second/third dispatcher season run).

## Evidence labels used

- **source-verified** — every claim about current behavior, from direct `src/` reads. All stage evidence-matrix rows are this class unless noted.
- **committed-artifact** — design intent from current `lat.md/`, `README.md`, `CHANGELOG.md` (dated evidence, not proof of today's runtime).
- **runtime-probed** — none. Dispatcher probes were **not authorized**; runtime is explicitly **not re-probed**. No claim of runtime success appears anywhere in the deliverables.
- **historical** — not used for status.

## Commands run / not run

- Run: read-only file reads, content search, `lat check` (graph validation only).
- Not run: `bun test`, `bun run check` (full check chain), any model provider, any dispatcher probe, any live run.

## Source symbols traced (all source-verified)

| Area | Symbols |
|---|---|
| Catalog | `catalog/crops.ts#loadCropCatalog:10`, `#parseCropCatalog:87`, `#findCropDefinition:165`, `#SPECIALTY_CROP_IDS:153`, `#assertCanonicalGddUnits:54`; `catalog/schemas.ts#CROP_IDS:43`, `CropCatalogSchema:245`; `catalog/seed-populations.ts#seedPopulationForCrop:207`; `catalog/data/crops/alfalfa.json:1-85`; `catalog/data/grain-handling.json:203-224` |
| Registry/plumbing | `tools/registry.ts#TOOL_REGISTRY:380`, `#TOOL_BY_NAME:432`, `#availableToolsForState:498`, `#providerVisibleTools:520`, `#exportToolSchemas:586`; `tools/registry-types.ts#normalizeToolArgKeys`, `#TOOL_ARG_ALIASES`; `runner/tool-validation.ts#validateToolArgs`; `runner/dispatcher.ts#invokeTool` |
| Tools | `tools/registry/observability.ts#getCropGuide:774`, `#getFieldStatus:182`; `tools/registry-work-order-planting.ts:135-167,200-269,485`; `tools/registry-work-order-harvest.ts#createHarvestWorkOrder:32`; `tools/registry-work-order-forage.ts#forageToolEntries:29`; `tools/registry/markets.ts#sellForageEntry:441`; `tools/registry/markets-tool-sell-spot.ts:88,123,304,397,488`; `tools/registry/logistics.ts:561,1201`; `tools/registry/markets-specialty.ts:1041`; `tools/registry/market-channels.ts:665` |
| Crop engine | `engine/crop-completion.ts#estimateHarvestMoisture:367`, `:499`, `:555`, `:631`, `:640`, `:873`, `:905`, `:1111`, `:1152`, `:1262`, `:1522`; `engine/agronomy.ts:754`, `:1301-1332`, `:1363`; `engine/phenology.ts#CropStage:35`, `#predictedFloweringDayFor:13`; `engine/crop-quality.ts#alfalfaEstablishmentFactor:278`, `#alfalfaStandAgeFactor:299`, `#alfalfaForageQuality:305`, `#harvestQualityOverlay:376`, `#advanceStoredCropQuality:465`, `#ROTATION_INTERVAL_YEARS:525`, `#rotationPathogenPressure:567`, `#forageMaturityFeedFactor:760`; `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct:30`, `#moistureCoupledHarvestLossPct:342`; `engine/harvest.ts#drydownMoisture:91`, `#moistureDiscountCents:136`, `#harvestToInventory:418`; `engine/forage.ts#FORAGE_CROPS:29`, `#FORAGE_STORAGE:63`, `#advanceCuring:304`, `#advanceForageNight:336`, `#baleForage:447`, `#forageBaleBlockedNotice:563`; `engine/drying.ts#safeStorageMoisture:68`, `#mycotoxinRiskIndex:565`; `engine/storage-logistics.ts#siloHeatingRisk:441`, `#binMixingSpoilageShare:595`; `engine/soil.ts` soil helpers; `engine/yield.ts#WATER_STRESS_KY:190`, `#waterStressFactor:89`, `#etDeficitYieldFactor:262`; `engine/timing-curves.ts#PLANTING_SLOPES:34`, `#FINAL_PLANTING_DAYS:744`, `#finalPlantingCoverage:782`, `#CONTRACT_GATED_CROPS:797`, `#contractSettlementMode:813`, `#CONTRACT_FALLBACK_FACTOR:822`, `#CRUSTING_EMERGENCE:353`; `engine/nutrient-demand.ts#UPTAKE_BASELINES.alfalfa:219`, `#cropNitrogenFixationFraction:429`, `#NUTRIENT_REMOVALS.alfalfa:316`, `#cumulativeBetaUptake:475`, `#betaUptakePeak:541`; `engine/crop-nutrients.ts#applyCropNutrientUptake:165`, `#settleCropNutrientsAtHarvest:290`; `engine/scheduler/machine-capability.ts:122-189`; `engine/labor-system.ts:597` |
| Settlement | `engine/market-sale-paths.ts#GRADE_DISCOUNTS:22`, `#settledLotPriceCents:108`; `engine/markets.ts#BASE_PRICES_CENTS.alfalfa:245`, `#sellSpotLot:654`; `engine/elevator.ts#buildSettlementTicket:755`; `engine/ledger.ts#postLedgerEntry`; `engine/tick.ts#CANONICAL_SYSTEM_ORDER:26`, `#runTick:80`; `engine/state/invariants.ts#assertStateInvariants`; `engine/scoring.ts#cropValueCents:943`; `engine/crop-valuation.ts#perennialStandValueCents:60` |
| Observation | `engine/observe.ts#buildObservation`, `#SaleableLotObservation:996`; `engine/observe-views.ts#projectFieldBlocks:1272`, `:1429`, `:1513`, `:1549`; `engine/observe-alerts.ts#noticeEnablingTool`; `catalog/data/equipment.json:383-400,626-647` |

## Gate summary

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical |
|---|---|---|---|---|---|---|---|
| 1 | ✓ | ✓ | ✓ | ~ | ✗ (ALF-07) | ✓ | ✓ |
| 2 | ✓ | ✓ | ✓ | ✓ | ~ | ✓ | ✓ |
| 3 | ✓ | ✓ | ✓ | ✗ (ALF-05) | ✓ | ✓ | ✓ |
| 4 | ✓ | ✓ | ✓ | ~ (ALF-01/06) | ✓ | ✓ | ✓ |
| 5 | ✓ | ✓ | ✓ | ~ (ALF-02/03) | ✓ | ✓ | ✓ |
| 6 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ~ |
| 7 | ✓ | ✓ | ✓ | ~ (ALF-12) | ✗ (ALF-09) | ✓ | ~ (ALF-10) |
| 8 | ✓ | ✓ | ✓ | ~ (ALF-01/06) | ~ | ✓ | ✓ |
| 9 | ✓ | ✓ | ✓ | ~ (ALF-02/03) | ✓ | ✓ | ✓ |
| 10 | ✓ | ✓ | ✓ | ~ (ALF-04/11) | ✓ | ✓ | ✓ |
| 11 | ✓ | ✓ | ~ | ✗ (ALF-01/02/04/08) | ✓ | ~ | ✓ |
| 12 | ✓ | ✓ | ✓ | ~ (ALF-02/04/11) | ✓ | ~ | ✓ |
| 13 | ✓ | ✓ | ✓ | ~ (ALF-14) | ✓ | ✓ | ~ (ALF-10) |

✓ pass · ~ partial · ✗ fail.

## Bottom line

- **Overall: Partially functional.**
- **Technical support: Partially functional.** The catalog-backed perennial crop loop (plant → per-cut stand → graded cut → `sell_spot` cash → NAV) is wired and invariant-checked; the hay-moisture, wet-baling, rain-to-grade, spoil-to-price, crop-guide and stand-age seams are not.
- **Economic viability: Not verifiable** from source alone and **not demonstrated** for this entity. The payable spot quote (15,000¢/t) is not the catalog reference (20,000¢/t), no committed alfalfa-specific fixed-seed NAV exists, and two parallel harvest loops prevent a single crop-level margin attribution.
- `lat check` was run after writing deliverables and **failed**. This audit modified no `lat.md/` file and wrote only to `entity-readiness/crops/alfalfa/` (outside the graph), so the failure is not attributable to any authored change; resolving it is out of scope under the prompt's hard "do not modify `lat.md/`" constraint.
