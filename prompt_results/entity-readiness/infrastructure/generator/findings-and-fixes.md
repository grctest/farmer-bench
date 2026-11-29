# Findings and fixes — generator

All active findings **source-verified** against current `src/` (2026-11-28); none runtime-probed. 0 Critical, 2 High, 4 Medium, 1 Low active. Prior packs are **historical/committed-artifact**.
## F-01 [High] construct work orders cannot restore this asset

**Evidence (source-verified).** `applyInfrastructureConstruction` (`infrastructure-assets.ts` 813-899) with `CONSTRUCT_CONDITION_GAIN_PCT=10` is live in the repair tool (`infrastructure.ts` 245-296), but `createOperationWorkOrder` (`registry-work-orders.ts` 300-339) requires a real `structureId` for `construct`, registering a generator creates no structure row, and `applyFieldOperationCompletion` (`crop-operations.ts` 1216-1217) dispatches only `construct_structure`. The repair tool does not verify order-to-asset binding.

**Fix.** Add `construct_infrastructure` keyed by `assetId`; dispatch it at completion; validate the binding in `repair_infrastructure_asset`.

**Regression.** + failed generator + asset-bound construct order → +10 condition, `failed:false`; − replayed/other-structure order rejected.

## F-02 [High] storm damage never reaches this asset

**Evidence (source-verified).** `applyStructureWeatherDamage` (`infrastructure-assets.ts` 1001-1145) accepts `assetIds`, but `events.ts` 818-832 supplies only `{eventId,severity,clock,seed}`; with no ids/field the asset loop (1050-1072) leaves assets untouched. `STRUCTURE_DAMAGE_EVENT_IDS` is exported but uncalled.

**Fix.** Pass exposed asset ids/`fieldId` from `events.ts` 820; wire or delete the constant.

**Regression.** + seeded hail lowers generator condition ≤40 and `generatorInfrastructureFactor` reads it; − replayed/protected asset no second hit.

## F-G1 [Medium] registration creates no power capacity/fuel/auto-transfer

**Evidence (source-verified).** The bridge exists and is live: `generatorInfrastructureFactor` (`power-system.ts` 112-123) returns 0 when any registered generator is failed or ≤20% condition; `generatorUsable` (124-141), `powerAvailable` (155-164) and `advancePowerNight` (232-281, `GENERATOR_BURN_L_PER_KW_NIGHT=0.05`) consume it. But `register_infrastructure_asset` (`infrastructure.ts` 150-180) only calls `addInfrastructureAsset`; capacity/fuel/autoTransfer come from `installGenerator` (`power-system.ts` 322-366), whose only caller is `automation-assets.ts` 213 for the automation purchase. `refuel_generator` targets `extendedSystems.power`, not the asset.

**Fix.** In `register_infrastructure_asset`, when `kind === 'generator'`, call `installGenerator` with published kW/fuel or add a binding tool; disclose the requirement in the response.

**Regression.** + register + install transfer + refuel → `powerAvailable` true in a seeded outage with 0.05 L/kW-night burn and <2-night alert; − failed asset → `generatorUsable` false.

## F-04 [Medium] observation omits assets; two notice codes lack an enabling tool

**Evidence (source-verified).** `projectInfrastructureView` (`observe-views.ts` 1270-1368) exposes `power` but no infrastructure-asset array. `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts` 2214-2316) maps `INFRASTRUCTURE_FAILED`, `GENERATOR_LOW_RESERVE`, `POWER_UNAVAILABLE` and `STORM_GRID_OUTAGE`, but not `INFRASTRUCTURE_INSPECTION_DUE` nor `INFRASTRUCTURE_FAILED_GENERATOR` (emitted at `infrastructure-assets.ts` 1707-1743).

**Fix.** Add an assets projection and `INFRASTRUCTURE_INSPECTION_DUE`/`INFRASTRUCTURE_FAILED_*` prefix rules.

**Regression.** + due notice offers inspection, failed notice offers repair, observation includes generator condition/fuel; − healthy generator offers no enabling tool.

## F-05 [Medium] `protect_flood_assets` refuses infrastructure asset ids

**Evidence (source-verified).** `protectAssetsFromFlood` (`infrastructure-assets.ts` 1320+) stamps infrastructure assets, but the tool (`infrastructure.ts` 735-813) builds `knownIds` from structures/machines only (745-748) and rejects generator ids with `UNKNOWN_ASSET`; result omits `protectedInfrastructureAssetIds`.

**Fix.** Add infrastructure ids to `knownIds`; return `protectedInfrastructureAssetIds`.

**Regression.** + sandbagging generator during flood protects it; − unknown id → `UNKNOWN_ASSET`, no flood → `NO_FLOOD`.

## F-07 [Medium] registration at condition 80 creates a cash/NAV asymmetry

**Evidence (source-verified).** Register posts full 100,000c basis but records `conditionPct: 80` (`infrastructure.ts` 162); NAV prices `basis*condition/100` (`scoring-nav-helpers.ts` 35-48) — cash −100,000c, NAV ≈+80,000c.

**Fix.** Register at 100 or price opening NAV at paid basis; document basis.

**Regression.** + NAV asset equals cash spent; − duplicate id rejected with no cash/NAV change.

## F-06 [Low] schema over-advertisement and divergent/dead helpers

**Evidence (source-verified).** No hand-written infrastructure schema; fallback echoes ignored `conditionPct`/`dueDay`/`repairCostCents`. `infrastructureAssetNavCents` (`infrastructure-service.ts` 306-311) is uncalled; `STRUCTURE_DAMAGE_EVENT_IDS` uncalled.

**Fix.** Mark ignored keys read-only; delete/align helper; delete/wire constant.

**Regression.** + provider rejects forged `dueDay`; − valid kind/assetId dispatches.

## Re-verification / now-fixed items

- **F-03 — RESOLVED:** scheduler field-block pause now discloses the failed asset. `scheduler/index.ts` 826-862 calls `infrastructureFieldGate` and emits its code, `failedKinds`, `failedAssetIds`, `scope` and `enablingTool` when a failed asset blocks a field; the prior hidden-cause claim no longer reproduces.

- **Still present:** F-01, F-02, F-G1, F-04, F-05, F-07, F-06.
- No source, test, config, catalog or `lat.md/` file was modified during this audit.
