# Verification — bin-and-silo steward farmer

**Re-run metadata:** 2026-11-28, current source commit `b22a8a34` (2026-11-28 01:32 UTC), re-verified after `d65e9624` and `b22a8a34`. Prior v6 deliverables dated 2026-11-27. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`
- `lat.md/crop-operations.md`, `lat.md/land-water.md`, `lat.md/marketing-channels.md`, `lat.md/machinery-labor.md`, `lat.md/weather.md`
- `README.md`, `CHANGELOG.md`

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` / `#providerVisibleTools` / `#availableToolsForState` / `#exportToolSchemas`
- `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` / `#fallbackArgKeysFor`
- `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `tools/registry-types.ts#normalizeToolArgKeys`, `runner/dispatcher.ts#invokeTool`
- `src/farmbench/tools/registry/storage.ts#storageToolEntries` / `#aerateStorage:977` / `#prepBin:440` / `BIN_PREP_EMPTY_FRACTION`; `tools/registry/observability.ts#getStorageStatus`
- `src/farmbench/engine/drying.ts#grainStorageRiskReadout` / `#aerateGrainLot:1228` / `#aerationEquilibriumMoisturePct:642` / `#grainNightShrinkLoss:374`
- `src/farmbench/engine/storage-logistics.ts#binPrepSpoilageMultiplier:276` / `#BIN_PREP_COST_CENTS:259` / `#storageCapacityAvailable` / `#binMixingDecision:743` / `#transferGrainLot` / `#rootQuantityCwt` / `#advanceWetHoldingClocks` / `#siloHeatingRisk:603`
- `src/farmbench/engine/market-system.ts#createMarketSystem` / `siloHeatingRisk:411` / `grainNightShrinkLoss:419` / `siloHeatingLossBu:431`
- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`; `engine/markets.ts#grainGradeAfterAging`; `engine/elevator.ts#settlementGradeAfterStorage` / `#elevatorMoistureDisposition` / `#inspectionDefectReveal`; `engine/market-sale-paths.ts#settledLotPriceCents`
- `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts#assertStateInvariants`; `engine/bin-entry.ts#assertBinEntryState`

## Method

Traced schema/availability → dispatcher → handler → engine mutation → Night → observation → ledger/NAV/scoring → invariants by direct source reads and targeted symbol searches. Whole-tree grep confirmed a single `aerateGrainLot` caller with a published constant, and `market-system.ts` was re-read to confirm heating shrink is priced.

## Evidence classes used

- **source-verified** for all current traces and finding statuses.
- **committed-artifact** for `lat.md/` docs, root `README.md`, `CHANGELOG.md`.
- **historical** for prior-audit claims retained only as leads.
- No **runtime-probed** evidence.

## Re-status of prior audit findings

- **H-42-1 — FIXED. M-42-2 — FIXED. M-42-3 — STILL OPEN. L-42-4 — STILL OPEN.**

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal state, invariants and persona profitability are not runtime-probed.
- No `bun test`, check chain, script or live provider was run.

## Caveat

Source snapshot only at commit `b22a8a34`. Persona params recorded in every artifact: seed `--seed 1` (not executed), `standard` rulesetId, default opening, 365-day horizon (1460 ticks). A source-only audit cannot assert dispatcher success or persona profitability.
