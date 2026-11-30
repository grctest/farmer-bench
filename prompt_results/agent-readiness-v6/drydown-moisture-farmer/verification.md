# Verification — grain dry-down and moisture farmer

**Re-run metadata:** 2026-11-28, current source commit `b170effbbb0f7473ba89e2949e8633039fece41e`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

**Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days (1460 ticks).

## Documents read (committed-artifact)

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/tool-domains.md`, `lat.md/crop-operations.md`, `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/finance.md`, `lat.md/scoring.md`, root `README.md`, `CHANGELOG.md`. Lat semantic search unavailable; direct reads used.

## Source modules read or symbol-inspected (source-verified)

- `tools/registry.ts#TOOL_REGISTRY:579-633`, `#validationSchemaFor:234-253`, `#fallbackInputSchema:256-269`, `#VALIDATION_ARG_KEYS:418-433`; `runner/tool-validation.ts:43-76`; `runner/dispatcher.ts:1291`; `tools/input-schema-fallbacks.ts#fallbackArgKeysFor:909`, `#COMMON_TOOL_ARG_KEYS:704-862`.
- `tools/registry/storage.ts#manage_storage:1518-1545`, `#dryBatch:568-711`, `#aerateStorage:982-1030`, `#estimateStorage:1291+`, `#store_grain:1550`; `tools/registry/observability.ts:1777`; `tools/registry/field-work.ts#harvest_field:418`; `tools/registry/logistics.ts:1982-1983`; `tools/registry/markets-tool-sell-spot.ts#sell_spot`.
- `engine/drying.ts#estimateDrying/#dryGrainLot/#planDryerBatch/#aerateGrainLot/#mycotoxinRiskIndex/#grainNightShrinkLoss`; `engine/harvest-moisture.ts#resolveAerationHumidity:323`, `#estimateFieldHarvestMoistureWithHumidityPct`, `#moistureCoupledHarvestLossPct`; `engine/calibrated-weather.ts`; `engine/harvest.ts#harvestGrade:172`, `#moistureDiscountCents:193`, `#harvestToInventory`; `engine/storage-logistics.ts#storageAirForDay:213-243`, `#advanceWetHoldingClocks:405`, `#siloHeatingRisk`; `engine/market-system.ts#createMarketSystem`; `engine/market-sale-paths.ts#settledLotPriceCents`; `engine/lender.ts#lienSaleGuard`; `engine/observe.ts#buildObservation`; `engine/state/invariants.ts`; `engine/scoring.ts`.

## Method

Traced registry → generated/declared schema → validation → `invokeTool` → handler → engine → Night → observation → ledger/NAV → invariants by direct reads. Whole-tree search confirmed `resolveAerationHumidity` has no caller; a direct string scan confirmed `targetMoisturePct`/`availableHours`/`maxMoisturePct` are absent from both schema vocabulary files. No dispatcher run, `bun test`, check chain or live provider.

## Evidence classes used

**source-verified** for current traces; **committed-artifact** for `lat.md/`/root docs; **historical** for prior text; no **runtime-probed** evidence.

## Re-status of prior findings

- **V31-01 / V31-02 / V31-03 — STILL OPEN (Low).** No source change resolved them.
- **V31-04 — NEW (Low).** Newly verified closed-schema parity seam.

## Unresolved checks / blockers

No fixed-seed 365-day run; terminal lot quantities, ledger, NAV and persona profitability not runtime-probed.

## Caveat

Source snapshot only; nothing outside this folder was modified. Source-only audit cannot assert dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER`, `src/farmbench/engine/calibrated-weather.ts#majorFloodTrafficabilityDays`; changed files `src/farmbench/engine/drying.ts`, `src/farmbench/engine/calibrated-weather.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/tools/registry/observability.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
