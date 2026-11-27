# Verification record — Tile drainage system (`DEFAULT_TILE_SYSTEM`) audit

## Authorization and boundaries

- Worked only inside `/workspace/farmer-bench`; wrote only to `entity-readiness/water/<entity-slug>/`.
- No changes to `src/`, `tests/`, catalogs, config, `lat.md/` or `plan-prompt/`.
- No `bun test`, no full check chain, no public-dispatcher probe and no live model provider (contract forbids them without operator authorization).
- Sibling entity packs were not used to establish status.

## Documents read (intent and implementation map only)

- All non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), with emphasis on `land-water.md`, `catalog-domains.md`, `weather.md`, `crops.md`, `information-programs.md`, `scoring.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `invariants.md`, `state-seams.md`, `entity-readiness-implementation.md` and `precision-agronomy.md`.
- Root `README.md` and `CHANGELOG.md`.
- `plans/` and `deferred/` were not read to establish current status.

## Source-first procedure

Findings were derived by direct reads of current source before consulting any prior audit folder. `lat search` was not required; `lat locate`/direct reads were used as the contract permits. Every cited symbol and tool name was checked with `grep`; absent symbols are recorded as findings (WF-17, WF-19) rather than dropped.

Trace chain exercised for every stage:

`TOOL_REGISTRY` (tools/registry.ts:401) → `providerVisibleTools` (:541) / `exportToolSchemas` (:607) → `availableToolsForState` (:519) → `validateToolArgs` (runner/tool-validation.ts:39) / `normalizeToolArgKeys` (tools/registry-types.ts:311) → `invokeTool` (runner/dispatcher.ts:805, core :888, catalog context :1390) → handler (tools/registry/water.ts, field-work.ts, water-operations.ts, infrastructure.ts, crop-animal-expansion.ts) → engine mutation (engine/water-rights.ts, tile-drainage.ts, water-operations.ts) → Night (`engine/automation.ts#runNightAutomations:318`, `engine/labor-system.ts:647`, `engine/agronomy-field-weather.ts:199-269`, `engine/agronomy-charges.ts:12`) → `buildObservation` (engine/observe.ts:2170) → `postLedgerEntry` (engine/ledger.ts:141) / `scoreFarmRun` (engine/scoring.ts) → `assertStateInvariants` (engine/state/invariants.ts:98).

Caller searches performed: `selectWaterSource`, `waterSourceById`, `waterSourceReliableFlowLpm`, `waterSourceDroughtAvailability`, `waterSourceCostCents`, `fieldWaterBudgetView`, `frostGuardActiveOn`, `applyWinteriseCompletion`, `irrigationWindowAdvice`, `irrigationStageWeight`, `pivotUniformityFactor`, `walkPivotInspection`, `variableIrrigationFactor`, `setVariableIrrigation`, `sensorIrrigationAdvice`, `advanceWaterOpsNight`, `armFrostProtection`, `checkStockWater`, `servicePivot`, `setDrainageOutlet`, `tileDrainageForSoilWater`, `drainedWaterloggingFactor`, `drainageTrafficabilityGain`, `effectiveDrainageCoefficientMmPerDay`, `drainageNightEffects`, `tileReopensField`, `applyTileBlowout`, `repairTileBlowout`, `tileBlowoutProbability`, `stormTileBlowoutProbability`, `decayTileCondition`, `tileAnnualMaintenanceCents`, `waterwayAnnualMaintenanceCents`, `waterwaySedimentLossForField`, `contractorTileWaterloggingRelief`, `setOutletBlocked`, `installTile`, `tileInstallationCostCents`, `waterStressFactor`, `lodgingLossFactor`, `waterStress`, `burstActive`, `clearBurstFromField`, `totalBurstRepairCostCents`, `frostProtectionOutcome`, `frostPlantingGate`, `fieldWaterSetbackCheck`, `acquireWaterRight`, `checkIrrigationFeasibility`, `irrigationEnergyCostCents`, `wellCapacityMm`, `irrigate_field`, `winterise_irrigation`, `repair_burst_pipe`, `get_winterisation_status`, `get_drainage_status`, `install_tile`, `repair_tile`, `manage_water_ops`, `schedule_irrigation`, `inspect_pivot`.

## Stage gate summary

| # | Stage | Exposed/Reachable/Executed/Effective/Observable/Settled | Repeatable/economic |
|---:|---|---|---|
| 1 | Identity and field state | P/P/P/P/P/P | UNVERIFIED |
| 2 | Installation and validation | P/P/P/F/P/P | UNVERIFIED |
| 3 | Drainage feasibility and soil-water gates | P/P/P/P/P/P | UNVERIFIED |
| 4 | Waterlogging and trafficability | P/P/P/P/P/P | UNVERIFIED |
| 5 | Condition, maintenance and decay | P/P/P/P/P/P | UNVERIFIED |
| 6 | Yield effect and uniformity | P/P/P/P/P/P | UNVERIFIED |
| 7 | Blowout, blowout repair and waterway | P/P/P/P/P/P | UNVERIFIED |
| 8 | Setbacks and environmental gates | P/F/P/F/F/P | UNVERIFIED |
| 9 | Drainage interaction | P/P/P/P/P/P | UNVERIFIED |
| 10 | Observation and alerts | P/P/P/P/P/P | UNVERIFIED |
| 11 | Ledger, NAV and settlement | P/P/P/P/P/P | UNVERIFIED |
| 12 | Profit, invariants and repeatability | P/P/P/P/P/P | NOT VERIFIABLE |

## Evidence classes and confidence

- `source-verified`: every file/symbol/line cited in the stage docs and findings was read directly; helper callers were checked by grep.
- `committed-artifact`: the whole-farm scripted reference in README.md:3 and CHANGELOG.md:9 is dated evidence only; it is not a per-entity water margin.
- `runtime-probed`: none. No runtime success is claimed anywhere in this pack.
- `historical`: none used to establish status.
- Source arithmetic is used only to prove mechanics and impossibilities (for example the 0.475 river drought cutoff, the 1,440 min/day capacity basis and the safe-integer ledger bound), never to assert a successful season.

## Fixed persona recorded but not executed

- Seed: 3 (the only profitable published `committed-artifact` seed); ruleset: `standard`; opening: canonical standard farm; horizon: 365 days across four phases; seed not re-probed.

## Post-task checklist status

- Read-only audit: no `lat.md/` file or `@lat:` code comment was added or changed, so the knowledge-graph update step does not apply.
- `lat check` was invoked and returned `Check failed` with no diagnostics; `lat` is not present on PATH in this environment (`command -v lat` finds nothing). This is a pre-existing tooling condition, not a change introduced by this read-only audit. No check-chain, lint or test command was run (contract forbids them).

## Items requiring authorization

1. One fixed-seed (seed 3) 365-day public-dispatcher run per entity, before and after the proposed fixes, recording NAV/cash/energy/right/hazard deltas.
2. A second-season replay to confirm expiry, drought state, burst history and tile condition persist across the year boundary.
3. Runtime confirmation of WF-01 (drought surface purchase) and WF-02 (silent setback gate) on a cloned run, never against production state.
