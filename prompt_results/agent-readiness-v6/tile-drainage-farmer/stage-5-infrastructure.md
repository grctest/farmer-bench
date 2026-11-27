# Stage 5 — Infrastructure

## Stage verdict: Partially functional

Infrastructure registration, inspection, repair and seeded Night failures are live and block field work; maintenance/runoff helpers remain published but unwired.

## Scope

Trace `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset` for ditches, culverts, lanes and entrances, including seeded Night failures and field-work blocking.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `infrastructureToolEntries` registers register/inspect/repair/status tools (infrastructure.ts:76, 120, 160, 206) | source-verified |
| Provider schema/fallback/aliases | keys `kind`, `assetId`/`asset_id`, `fieldId`, `conditionPct`, `dueDay`, `repairCostCents` (input-schema-fallbacks.json) | source-verified |
| Dispatcher validation | standard `validateToolArgs` + phase gating | source-verified |
| Handler | register/inspect/repair mutate `extendedSystems.infrastructure.assets` with condition and due days (infrastructure.ts:76-205) | source-verified |
| Engine mutation | `INFRASTRUCTURE_ASSET_KINDS` covers ditches/culverts/lanes/entrances plus fences, barns, bins, wells, pumps, generators; `advanceInfrastructureNight` rolls seeded failures and notices (infrastructure-assets.ts:633) | source-verified |
| Scheduler/Night caller | `runNightAutomations` and night scheduler call infrastructure failures (automation.ts:127, scheduler/index.ts:343); `infrastructureBlocksField` gates field work (infrastructure-assets.ts:325) | source-verified |
| Persisted state/invariants | `assertInfrastructureState` (infrastructure-assets.ts:532) from `assertStateInvariants` | source-verified |
| Observation | `get_infrastructure_status` returns assets with due day, failed status and repair cost (infrastructure.ts:206-216) | source-verified |
| Ledger/NAV/scoring | structure condition write-down owned by `applyStructureWeatherDamage` (scoring.ts#environmentalQualityBreakdown) | source-verified |

## Positive path

Register a ditch, inspect it, let a seeded Night failure mark it failed; field work on the affected field is refused until `repair_infrastructure_asset` restores condition, which the status tool reports.

## Negative/guard path

Unknown asset or wrong kind is rejected by the handler; invalid inventory fails `assertInfrastructureState` rather than silently persisting.

## Findings

- **TD-03 (Medium):** `tileAnnualMaintenanceCents` (tile-drainage.ts:547), `waterwayAnnualMaintenanceCents` (tile-drainage.ts:554), `decayTileCondition` (tile-drainage.ts:488) and `yardRunoffRouting` (tile-drainage.ts:572) are reachable only through `drainageNightEffects`, which has no caller. Fix: call `drainageNightEffects` from `src/farmbench/engine/finance/household-night.ts#structuresWearNight` or `src/farmbench/engine/automation.ts#runNightAutomations` so annual maintenance and decay settle.

Source label: source-verified throughout. No runtime probe was run.
