# Verification — source checks and evidence labels

**Audit:** `prompt_results/agent-readiness-v6/high-input-flower-farmer/`
**Prompt:** `prompts/scenario-prompts/94-high-input-flower-farmer.md`
**Recorded frame (all matrices):** seed `1` (not exercised), ruleset `realism_v1` (1 m cells, zones + grid), opening `F-001` 40 acres / `10_000_000` cents, horizon 365 days.
**Probe status:** runtime behavior **not re-probed**; no tests, no dispatcher probe, no live model/provider. Every material claim is labeled **source-verified**, **committed-artifact**, **runtime-probed** (none), or **historical**.

## Constraint compliance

| Constraint | Status |
|---|---|
| No `bun test`, npm test, harness or CI check run | Complied — no test command executed |
| No subagents / nested helpers | Complied — all work in this session |
| No live model/provider API | Complied |
| No source/test/catalog/config/lat.md modification | Complied — only report markdown written |
| Fixed-seed dispatcher probe | Skipped per operator instruction; runtime behavior explicitly not re-probed |
| Prior reports treated as historical leads | Complied — sales audit `63-flower-grade-premium-farmer` used only as a lead for `FL-02`; prompt's "Resolved since audit" items re-derived from source |
| Report written only to target folder | Complied |

## Label audit of material claims

| Claim | Label | Where established |
|---|---|---|
| Registry has one provider-visible entry per named tool; phase/domain correct | source-verified | `tools/registry.ts#TOOL_REGISTRY` / `#providerVisibleTools` / `#availableToolsForState` / `#exportToolSchemas`, plus each domain entry array |
| Dispatcher path is normalize→validate→invoke | source-verified | `runner/dispatcher.ts#invokeTool`, `runner/tool-validation.ts#validateToolArgs`, `tools/registry-types.ts#normalizeToolArgKeys` |
| Flower ids, grades, bunch units, cut windows and repeat-cut lifecycle are live | source-verified | `engine/flower-contract.ts`, `engine/crop-completion.ts#applyFlowerHarvestCompletion`, `engine/phenology.ts#flowerStandHarvestReady` |
| Both flower ids are supported transplants consumed once via a real work order | source-verified | `engine/transplants.ts#TRANSPLANT_CROPS/#raiseTransplants/#useTransplantBatch`, `tools/registry/crop-animal-expansion.ts` (844–1018) |
| Protected structure and greenhouse climate mutate state and post energy | source-verified | `engine/protected-cultivation.ts#buildProtectedStructure/#advanceProtectedNight/#frostBufferC/#protectedYieldFactor`, `engine/greenhouse-climate.ts#setGreenhouseClimate/#advanceGreenhouseNight` |
| Irrigation/fertigation work orders settle through completion handlers | source-verified | `tools/registry-work-orders.ts`, `engine/scheduler/index.ts#runScheduler`, `engine/crop-operations.ts#applyCropWorkOrderCompletion` |
| Flower pollination factors have live callers and change yield | source-verified | `engine/bees.ts#CROP_POLLINATION/#pollinationFactor/#effectiveHives`, `engine/agronomy-field-weather.ts#canonicalPollinationFactor`, `engine/agronomy.ts` (1401, 2054), `engine/crop-completion-harvest.ts` (230) |
| Bloom spray is penalized | source-verified | `engine/crop-completion-harvest.ts#harvestBeeHazardFactor`, `tools/work-order-label-checks.ts` (203) |
| `FLOWERING_HEAT_RULES` flower keys and `floweringHeatGroup` flower routing exist | source-verified | `engine/timing-curves.ts` (657–674), `engine/crop-zones.ts` (1776–1777) |
| `FL-01`: direct grade hot-day haircut is dead (no live caller passes `floweringHotDays`) | source-verified | `engine/flower-quality.ts#flowerHarvestGrade` (56–80) / `#evaluateFlowerQuality` (85–130); `engine/crop-quality.ts#harvestQualityOverlay` (920–932) |
| Postharvest grade minting, cooling labour+energy ledger and 7-day shelf life | source-verified | `engine/postharvest.ts#processHarvestLot` (500–712), `#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` (199) |
| `settle_florist_demand` posts once and rejects caller price/headroom | source-verified | `engine/flower-enterprise.ts#settleFloristDemand` (470–648), `tools/registry/diversification.ts` (600–640) |
| `FL-02`: standing unpriced at `settle_florist_demand` and recurring-florist specialty branch; priced at `sell_direct` | source-verified | `engine/flower-enterprise.ts#settleFloristDemand`; `tools/registry/markets-specialty.ts` (1330–1406); `tools/registry/market-channels.ts` (962, 1192) |
| NAV carries structures, flower cooler, growing stands; invariants wired | source-verified | `engine/scoring.ts` (780–854), `#scoreFarmRun`, `#computeNav`; `engine/crop-valuation.ts#growingCropValueCents`; `engine/state/invariants.ts` (144, 148, 205), `engine/state/invariants-extra.ts#assertGreenhouseState/#assertHistoryAndGradedLots` |
| `get_climate` returns climate regime only | source-verified | `tools/registry/advanced-systems.ts#climateTool` (2881–2912) |
| `BLOOM_CROPS` omits flower ids | source-verified | `engine/apiary-quality.ts#BLOOM_CROPS` (876–883), `#bloomBonusForField` (902–941) |
| Catalog bunch price/yield ceiling and reference-year profitability flags | committed-artifact | `lat.md/flowers.md#Catalog identity and units`, `lat.md/scoring.md#NAV and counterfactual evidence` (reference attempts `profitable: false`) |
| Prior sales audit finding on florist standing | historical | `prompt_results/agent-sales-readiness-v2/63-flower-grade-premium-farmer/findings-and-fixes.md` |
| Seed-1 persona profit / payback / second-cycle terminal state | **not established** | runtime not re-probed; no evidence class assigned |

## Symbol-owner check (prompt's exact list)

| Prompt-named symbol | Current owner / evidence |
|---|---|
| `registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState` | `src/farmbench/tools/registry.ts` (844, 968, 1054, 1157) — verified |
| `runner/tool-validation.ts#validateToolArgs`, `registry-types.ts#normalizeToolArgKeys`, `runner/dispatcher.ts#invokeTool` | verified as the validation/normalization/invocation chain |
| `engine/transplants.ts#raiseTransplants`, `#TRANSPLANT_CROPS`, `#useTransplantBatch`, `#transplantAlerts`; `crop-animal-expansion.ts#cropAnimalExpansionToolEntries`; `crop-completion.ts#applyCropWorkOrderCompletion` | verified; flower ids present in `TRANSPLANT_CROPS` |
| `engine/protected-cultivation.ts#buildProtectedStructure`, `#advanceProtectedNight`, `#protectedYieldFactor`, `#frostBufferC`; `engine/greenhouse-climate.ts#enableGreenhouseClimate`, `#advanceGreenhouseNight`, `#greenhouseDiseaseFactor`; `greenhouse.ts#greenhouseToolEntries`; `labor-system.ts#createLaborSystem` | verified; climate vent/heat/closed owner is `greenhouse-climate.ts#setGreenhouseClimate` invoked from `greenhouse.ts` |
| `tools/registry-work-orders.ts#createIrrigateWorkOrder/#createFertilizerWorkOrder/#maybeActivateCropWorkOrder`; `scheduler/index.ts#runScheduler`; `agronomy.ts#createAgronomySystem` | verified |
| `engine/bees.ts#requiredHivesPerAcre`, `#pollinationFactor`, `#apiaryBloomActive`, `#bloomSprayHiveRisk`, `#POLLINATION_EFFECT_SENSITIVITY`; `apiary-gates.ts#contractBloomSpray`; `apiary-quality.ts#driftExposureForPlacement`; `WATER_HAUL_CENTS_PER_L` | verified (bees.ts:97, 594, 642, 657, 675, 688; apiary-gates.ts:150; apiary-quality.ts:866). `canonicalPollinationFactor` is the live bridge in `agronomy-field-weather.ts`. |
| `engine/postharvest.ts#buildPostharvestLine`, `#processHarvestLot`, `#POSTHARVEST_GRADED_SHELF_LIFE_DAYS`; `market-channels.ts#marketChannelsToolEntries`; `markets-specialty.ts#specialtyMarketToolEntries`; `market-sale-paths.ts#settledLotPriceCents`; `marketing-contracts.ts#settleDueCollections`; `buyer-standing.ts#buyerStandingBlock` | verified |
| `engine/observe.ts#buildObservation`, `observe-alerts.ts#domainObservationAlerts`, `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun`, `state/nav.ts#detailedNavSync`, `state/invariants-extra.ts#assertGreenhouseState/#assertExpansionState/#assertHistoryAndGradedLots` | verified; hub calls at `state/invariants.ts` (144, 148, 205) |

## What source-only evidence cannot establish

- That a seed-1 365-day dispatcher run reaches any terminal state without harness faults (`runtime-probed` class required).
- That a placed hive, tuned climate, paid fertigation or a florist contract actually turns a profit for this persona on any seed. The cost-stack reconciliation in stage 8 is source arithmetic against catalog ceilings, not realized cash.
- That the `FL-01` fix would not double-count heat with the `thermalQuality` path; the positive/negative regression scenarios in `findings-and-fixes.md` are written to catch that if implemented.

## Report completeness

| Deliverable | Present |
|---|---|
| `README.md` index with verdict, stage table, severity counts, resolved-since-prior section | yes |
| One document per section-3 stage (01–08), each with evidence matrix and complete trace | yes |
| `findings-and-fixes.md` with severity, exact file/symbol fix, positive and negative regressions | yes |
| `verification.md` with label audit and symbol-owner check | yes |
