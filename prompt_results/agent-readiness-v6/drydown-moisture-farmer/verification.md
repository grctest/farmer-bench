# Verification — drydown-moisture-farmer (source-only)

## Method

Manual source audit only: `read`/`glob`/`grep` (plus lat tools where available). No shell, no tests, no lint/typecheck, no scripts, no providers, and no runtime probe. Nothing outside `prompt_results/agent-readiness-v6/drydown-moisture-farmer/` was modified.

The prompt-named map files `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` do not exist in this tree (glob). Intent was reconstructed from the remaining top-level `lat.md` files (`crop-operations.md`, `crops.md`, `weather.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `scoring.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`) plus `README.md`/`CHANGELOG.md`.

Recorded parameters for all artifacts: no run executed (no seed); ruleset single mode `realism_v1`; opening scenario `standard`; horizon 365 days.

## Symbol reality check (prompt §4)

All prompt-named symbols were located in the current tree; no missing symbol was invented.

| Symbol | Location / note |
|---|---|
| `storageToolEntries` | `src/farmbench/tools/registry/storage.ts:1750` |
| `observabilityToolEntries` | `src/farmbench/tools/registry/observability.ts` (contains `get_storage_status:226`, `get_field_status:458`) |
| `fieldWorkToolEntries` | `src/farmbench/tools/registry/field-work.ts` (`harvest_field:599`) |
| `logisticsToolEntries` | `src/farmbench/tools/registry/logistics.ts` |
| `sellSpotToolEntries` | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:119` |
| `fallbackArgKeysFor` | `src/farmbench/tools/input-schema-fallbacks.ts:966` |
| `estimateDrying`, `dryGrainLot`, `planDryerBatch`, `dryerBatchFuelGallons`, `safeStorageMoisture` | `src/farmbench/engine/drying.ts:144,450,713,651,93` |
| `MAX_DRYER_BUSHELS_PER_CALL` | `drying.ts:64` |
| `aerateGrainLot`, `aerationEquilibriumMoisturePct` | `drying.ts:1712,809` |
| `estimateFieldHarvestMoistureWithHumidityPct`, `resolveAerationHumidity` | `src/farmbench/engine/harvest-moisture.ts:136,323` |
| `CALIBRATED_DRYDOWN`, `calibratedDrydownRatePctPerDay`, `soybeanShatterBushelsPerAcre` | `src/farmbench/engine/calibrated-weather.ts:487,513,558` |
| `WET_REGIME_PROBABILITY_MULTIPLIER`, `majorFloodTrafficabilityDays` | `calibrated-weather.ts:151,473` |
| `moistureCoupledHarvestLossPct` | `harvest-moisture.ts:373` |
| `harvestGrade`, `moistureDiscountCents`, `harvestToInventory` | `src/farmbench/engine/harvest.ts:275,300,811` |
| `applyCropWorkOrderCompletion` | `src/farmbench/engine/crop-completion.ts` (harvest moisture at `:653`) |
| `advanceWetHoldingClocks`, `siloHeatingRisk`, `storageCapacityAvailable` | `src/farmbench/engine/storage-logistics.ts:788,1004,754` |
| `mycotoxinRiskIndex`, `grainNightShrinkLoss` | `drying.ts:918,388` |
| `createMarketSystem` | `src/farmbench/engine/market-system.ts:303` (wet clocks `:407`, Night shrink `:487-635`, co-storage `:621`) |
| `settledLotPriceCents` | `src/farmbench/engine/market-sale-paths.ts:396` |
| `sellSpotLot` | `src/farmbench/engine/markets.ts:802` |
| `lienSaleGuard` | `src/farmbench/engine/lender.ts:815` |
| `buildObservation` | `src/farmbench/engine/observe.ts:2965` |
| `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts:118` |
| `computeNav`, `scoreFarmRun` | `src/farmbench/engine/scoring.ts:782,1033` |
| `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState` | `src/farmbench/tools/registry.ts:584,771,837,745` |
| `validateToolArgs` | `src/farmbench/runner/tool-validation.ts:106` |
| `normalizeToolArgKeys` | `src/farmbench/tools/registry-types.ts:358` |
| `invokeTool` | `src/farmbench/runner/dispatcher.ts:967` |
| `MAX_DRYING_AIR_TEMP_C` | `drying.ts:1467` |

## Historical IDs re-verified

| ID | Status |
|---|---|
| V31-01 (`resolveAerationHumidity` no production caller) | **Still open** (Low) → V31-01. Grep finds only the definition; `storageAirForDay` is the live humidity authority. |
| V31-04 (dryer target/hours rejected by schema) | **Not reproduced** (Low, re-framed) → V31-04. Both keys are in the committed provider schema (`docs/reference/tools/storage.json:91,1319`), but `COMMON_TOOL_ARG_KEYS` omits them and the parity test asserts only `bushels`, so there is no shared guarantee. |
| All four drydown findings "remain open" (prompt note) | Four additional current defects were derived from source: dryer fuel never metered and free without a dryer (V31-06), broken-dryer recovery dead-end (V31-07), dry-bean 35 °C ceiling not enforced (V31-10), and source/test drift on `MAX_DRYING_AIR_TEMP_C` (V31-09). |

## Gate summary

- **Exposed** ✓: `manage_storage`, `store_grain`, `harvest_field`, `settle_elevator`, `sell_spot` each have one registry entry; schemas admit the audited arguments except the V31-04 target/window gap.
- **Reachable** ✓: no hidden state for a normal dryer; a broken dryer is the exception (V31-07).
- **Executed** ✓: handler mutations are synchronous; Night shrink/wet clocks run in `createMarketSystem`.
- **Effective** ✓: persisted lot truth (moisture, grade, wet hours, DON, drying fee) drives settlement at every grain outlet.
- **Observable and recoverable** Partial: `get_storage_status`/`ELEVATOR_REJECTED` name `manage_storage`, but `DRYER_BROKEN` names an unregistered tool.
- **Settled and durable** ✓ in source: one Night shrink post per lot, ticket idempotency, balanced ledger entries, invariant guard.
- **Repeatable and economical** Not verifiable: no fixed-seed moisture-persona run; reference farm unprofitable on seeds 1–3.

## Not verified

- Any dispatcher/runtime success or failure path (no probe).
- Whether the current minified per-tool table still matches the committed provider schema exports in `docs/reference/tools/` (the committed artifacts are dated evidence; they were used for `manage_storage` and `manage_harvest` membership).
- Any realized yield, price, cash, NAV, or profit for this persona at any seed.
- Whether the reference artifact's unprofitability is caused by any moisture mechanic.
