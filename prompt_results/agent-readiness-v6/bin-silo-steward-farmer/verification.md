# Verification

Source-only re-verification on 2026-12-29 against the current `src/` and
`lat.md/` tree. No dispatcher probe, no `bun test`, no live provider was run.
All claims below are `source-verified` unless labelled otherwise.

## Probe status

| Item | Status |
|---|---|
| Fixed-seed dispatcher probe | **not run** (no operator authorization) |
| `bun test` / full check chain | not run |
| Live model provider | not called |
| Runtime success claimed | **no** |
| Economic viability claimed | **no** |
| Seed/ruleset/scenario/horizon recorded for a future probe | seed `1`, `realism_v1`, `standard`/`full`, default opening scenario, 365 days |

## Prompt-cited symbol anchors

| Anchor | File | Present | Reached by live caller | Evidence |
|---|---|---|---|---|
| `tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes (registry index) | source-verified |
| `tools/registry.ts#providerVisibleTools` | yes | yes | yes | source-verified |
| `tools/registry.ts#availableToolsForState` | yes | yes | yes | source-verified |
| `tools/registry.ts#exportToolSchemas` | yes | yes | yes | source-verified |
| `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | yes | source-verified |
| `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | source-verified |
| `runner/tool-validation.ts#validateToolArgs` | yes | yes | yes (`dispatcher.ts`) | source-verified |
| `tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | source-verified |
| `runner/dispatcher.ts#invokeTool` | yes | yes | yes | source-verified |
| `tools/registry/storage.ts#storageToolEntries` | yes | yes | yes | source-verified |
| `tools/registry/observability.ts#getStorageStatus` | yes (module-local const) | yes | yes via `observabilityToolEntries` | source-verified |
| `engine/drying.ts#grainStorageRiskReadout` | yes | yes | yes | source-verified |
| `engine/storage-logistics.ts#binPrepSpoilageMultiplier` | yes | yes | yes (`market-system.ts`) | source-verified |
| `engine/storage-logistics.ts#BIN_PREP_COST_CENTS` | yes | yes | yes | source-verified |
| `engine/market-system.ts#createMarketSystem` | yes | yes | yes | source-verified |
| `engine/storage-logistics.ts#storageCapacityAvailable` | yes | yes | yes | source-verified |
| `engine/storage-logistics.ts#binMixingDecision` | yes | yes | yes | source-verified |
| `engine/storage-logistics.ts#transferGrainLot` | yes | yes | yes | source-verified |
| `engine/storage-logistics.ts#rootQuantityCwt` | yes | yes | yes | source-verified |
| `engine/drying.ts#aerateGrainLot` | yes | yes | yes (`aerateStorage`) | source-verified |
| `engine/drying.ts#aerationEquilibriumMoisturePct` | yes | yes | yes | source-verified |
| `engine/storage-logistics.ts#advanceWetHoldingClocks` | yes | yes | yes (`market-system.ts`) | source-verified |
| `engine/drying.ts#grainNightShrinkLoss` | yes | yes | yes | source-verified |
| `engine/storage-logistics.ts#siloHeatingRisk` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#failedStorageSpoilageFactor` | yes | yes | yes | source-verified |
| `engine/crop-quality.ts#advanceStoredCropQuality` | yes | yes | yes (`agronomy.ts`) | source-verified |
| `engine/markets.ts#grainGradeAfterAging` | yes | yes | yes | source-verified |
| `engine/elevator.ts#settlementGradeAfterStorage` | yes | yes | yes | source-verified |
| `tools/registry/logistics.ts#logisticsToolEntries` | yes | yes | yes | source-verified |
| `engine/elevator.ts#elevatorMoistureDisposition` | yes | yes | yes | source-verified |
| `engine/elevator.ts#inspectionDefectReveal` | yes | yes | yes | source-verified |
| `engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | source-verified |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | yes | source-verified |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | yes | source-verified |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes (`dispatcher.ts`, `scheduler/index.ts`) | source-verified |
| `engine/bin-entry.ts#assertBinEntryState` | yes | yes | yes | source-verified |
| `engine/drying.ts#MAX_DRYING_AIR_TEMP_C` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR` | yes | yes | yes | source-verified |
| `engine/crop-quality.ts#publishedTestWeightBandForCrop` | yes | yes | yes | source-verified |

No prompt-cited anchor is missing. `getStorageStatus` is a local const in
`observability.ts`; it is reachable through the exported
`observabilityToolEntries` array, so the prior "not exported" note was not a
functional defect.

## lat.md references consulted

`lat.md/crop-operations.md`, `lat.md/land-water.md`, `lat.md/marketing-channels.md`,
`lat.md/machinery-labor.md`, `lat.md/weather.md`, `lat.md/tool-catalog.md`,
`lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/lat.md`,
`lat.md/provenance-integrity.md`, plus root `README.md` and `CHANGELOG.md`
(all present).

## Key behavioural traces re-derived

| Behaviour | Result | Evidence |
|---|---|---|
| `prep_bin` cost 2,500c posted once | pass | source-verified |
| Empty-bin fraction enforced in tool | pass | source-verified |
| Empty-bin fraction enforced at Night | pass (`storedQuantity` passed) | source-verified |
| `binPrepSpoilageMultiplier` 0.6 / 0.45 | pass | source-verified |
| Prep survives year boundary | **fail** (F-04) | source-verified |
| Same-year re-prep / bait upgrade | **fail** (F-03) | source-verified |
| `store_grain` capacity & spread gates | pass (bu grain) | source-verified |
| `lb` oilseed assignment survives invariant | **fail** (F-02) | source-verified |
| `move` capacity for lb oilseed | **fail** (F-05) | source-verified |
| Aeration fan cost/air caller-proof (H-42-1) | pass | source-verified |
| Aeration fan-hour cap | pass | source-verified |
| Wet-holding clock advances each phase | pass | source-verified |
| Silo heating shrink (M-42-2) | pass | source-verified |
| Failed-asset 2× spoilage | pass | source-verified |
| Repair avoids duplicate charge | pass | source-verified |
| Pest gate on haul | pass | source-verified |
| Pest gate on spot/direct/settle | **fail** (F-01) | source-verified |
| Settlement replay key | pass | source-verified |
| Wet barley double shrink | **fail** (F-07) | source-verified |
| NAV includes inventory + structures | pass | source-verified |

## Summary

- Anchors checked: 39 — missing: 0
- Findings: 1 Critical, 1 High, 4 Medium, 1 Low (F-01..F-07)
- Resolved since prior audit: H-42-1, M-42-2; M-42-3 partially fixed
- Overall verdict: **Partially functional** (source-verified)
- Economic verdict: **not verifiable** (no fixed-seed run)
