# Verification — grain dry-down and moisture farmer

**Re-run metadata:** 2026-11-28, current source commit `b22a8a34` (2026-11-28 01:32 UTC), re-verified after `d65e9624` and `b22a8a34`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks).

## Documents read (committed-artifact)

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/tool-domains.md`
- `lat.md/crop-operations.md`, `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/finance.md`, `lat.md/scoring.md`
- Root `README.md`, `CHANGELOG.md`

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY/providerVisibleTools/exportToolSchemas/availableToolsForState`; `runner/tool-validation.ts#validateToolArgs`; `tools/registry-types.ts#normalizeToolArgKeys`; `runner/dispatcher.ts#invokeTool`
- `src/farmbench/tools/registry/storage.ts#storageToolEntries` / `manage_storage:1506` / `store_grain:1538` / `aerateStorage:983`
- `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` / `get_storage_status` / disclosure `:1777`
- `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` / `harvest_field`
- `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` / `settle_elevator` / `moistureDiscountPreviewCents:1982-1983`
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` / `sell_spot`
- `src/farmbench/engine/drying.ts#estimateDrying:132` / `#dryGrainLot:436` / `#planDryerBatch:590` / `#dryerBatchFuelGallons:538` / `#safeStorageMoisture:91` / `#aerateGrainLot:1228` / `#aerationEquilibriumMoisturePct:642` / `#mycotoxinRiskIndex:751` / `#grainNightShrinkLoss:374`
- `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoistureWithHumidityPct:136` / `#resolveAerationHumidity:323` / `#moistureCoupledHarvestLossPct:373`
- `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_DRYDOWN` / `#calibratedDrydownRatePctPerDay:426` / `#soybeanShatterBushelsPerAcre:471`
- `src/farmbench/engine/harvest.ts#harvestGrade:172` / `#moistureDiscountCents:193` / `#harvestToInventory`
- `src/farmbench/engine/storage-logistics.ts#storageAirForDay:213-243` / `#advanceWetHoldingClocks:405` / `#siloHeatingRisk:603` / `#storageCapacityAvailable:371`
- `src/farmbench/engine/market-system.ts#createMarketSystem`; `market-sale-paths.ts#settledLotPriceCents`; `lender.ts#lienSaleGuard`
- `src/farmbench/engine/observe.ts#buildObservation`; `state/invariants.ts#assertStateInvariants`; `scoring.ts#computeNav/#scoreFarmRun`

## Method

Traced `TOOL_REGISTRY` → visibility/schema/availability → validation/normalization → `invokeTool` → handler → engine mutation → Night → observation → ledger/NAV → invariants by direct reads. Whole-tree search confirmed `resolveAerationHumidity` has no caller; `storageAirForDay` is the live humidity authority.

## Evidence classes used

- **source-verified** for all current traces and finding statuses.
- **committed-artifact** for `lat.md/` docs and root `README.md`/`CHANGELOG.md`.
- **historical** for prior-audit claims retained only as leads.
- No **runtime-probed** evidence.

## Re-status of prior audit findings

- **V31-01 — STILL OPEN (Low):** helper still uncalled.
- **V31-02 — STILL OPEN (Low):** preview disclosure not mirrored in `sell_spot`.
- **V31-03 — STILL OPEN (Low):** doc/helper precedence contradiction persists.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal lot quantities, ledger, NAV and persona profitability not runtime-probed.
- No `bun test`, check chain, script or live provider was run.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog, golden artifact or `lat.md/` file was modified. A source-only audit cannot assert dispatcher success or persona profitability.
