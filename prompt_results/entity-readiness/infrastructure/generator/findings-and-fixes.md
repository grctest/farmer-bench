# Findings and fixes — generator

All findings **source-verified** against current `src/` (2026-11-28); none runtime-probed. Overall: 0 Critical, 2 High, 5 Medium, 1 Low. Re-verification of the prior pack found **no finding resolved** by recent source changes; prior reports are **historical/committed-artifact**.

## F-01 [High] `construct` work orders cannot restore this asset through the normal order path

**Evidence.** `applyInfrastructureConstruction` (`infrastructure-assets.ts` 565-651) + `CONSTRUCT_CONDITION_GAIN_PCT=10` (89) live in the repair tool (`infrastructure.ts` 245-296). `createOperationWorkOrder` (`registry-work-orders.ts` 335-341) rejects `construct` without a real `structureId`; registering a `generator` creates no structure row; `applyFieldOperationCompletion` (`crop-operations.ts` 1216-1225) dispatches only `construct_structure`. The repair-tool branch does not verify the order's bound asset, so it is reachable only by misapplying an unrelated structure order. Failed jobs grant no free condition.

**Fix.** Add `construct_infrastructure` effect keyed by `assetId` in `createOperationWorkOrder`; dispatch in `applyFieldOperationCompletion`; validate order-to-asset binding in `repair_infrastructure_asset`.

**Regression.** + fail generator, complete asset-bound construct order, repair -> +10, `failed:false`, one stamp; - replayed order -> `NO_CONSTRUCT_REMAINING`; other-structure order -> `PRECONDITION_FAILED`.

## F-02 [High] Storm damage never reaches this asset

**Evidence.** `applyStructureWeatherDamage` (`infrastructure-assets.ts` 751-866, cap 40) accepts `assetIds`, but `events.ts` 621-635 passes only `{eventId,severity,clock,seed}`; with no ids/field the asset loop leaves assets untouched (811-817). `STRUCTURE_DAMAGE_EVENT_IDS` uncalled. Flood reaches assets via `applyFloodAssetExposure` (`events.ts` 650).

**Fix.** Pass exposed asset ids/`fieldId` from `events.ts` 623; wire or delete `STRUCTURE_DAMAGE_EVENT_IDS`.

**Regression.** + seeded hail reduces generator condition <=40 and `generatorInfrastructureFactor` reads it; - replayed/protected asset no second damage.

## F-03 [Medium] Scheduler field-block pause hides the failed asset

**Evidence.** `infrastructureFieldGate` (`infrastructure-service.ts` 266-290) offers ids/kinds/scope/`enablingTool`, but only the status tool calls it (`infrastructure.ts` 373). Scheduler emits `WORK_ORDER_PAUSED`/`'field not trafficable'`/`advance_one_day` (`scheduler/index.ts` 824-849).

**Fix.** Call `infrastructureFieldGate` in `scheduler/index.ts` 824-849 and emit its code/data + `repair_infrastructure_asset`.

**Regression.** + failed generator pauses named order with repair hint; - unscoped asset -> `scope:'unscoped'`.

## F-04 [Medium] Observation omits the asset and two notice codes lack an enabling tool

**Evidence.** `projectInfrastructureView` (`observe-views.ts` 1539-1637) has `power` (grid/fuel/load) but no infrastructure-asset array. `noticeEnablingTool` map (`observe-alerts.ts` 2214-2315) maps `INFRASTRUCTURE_FAILED`, `GENERATOR_LOW_RESERVE`, `POWER_UNAVAILABLE`, `STORM_GRID_OUTAGE` but not `INFRASTRUCTURE_INSPECTION_DUE` nor `INFRASTRUCTURE_FAILED_GENERATOR` (emitted at `infrastructure-assets.ts` 1479-1493).

**Fix.** Add assets projection in `projectInfrastructureView`; add due/inspection and `INFRASTRUCTURE_FAILED_*` prefix rules in `NOTICE_TOOL_BY_CODE`.

**Regression.** + due notice offers inspection, failed notice offers repair, observation includes generator condition/fuel/next tool; - healthy generator no enabling tool.

## F-05 [Medium] `protect_flood_assets` refuses infrastructure asset ids

**Evidence.** `protectAssetsFromFlood` (`infrastructure-assets.ts` 1070-1135) stamps infrastructure assets, but `protect_flood_assets` (`infrastructure.ts` 735-813) builds `knownIds` from structures/machines only (745-748) and rejects generator ids with `UNKNOWN_ASSET`; result omits `protectedInfrastructureAssetIds`.

**Fix.** Add infrastructure asset ids to `knownIds`; return `protectedInfrastructureAssetIds`.

**Regression.** + sandbagging generator during flood protects it; - unknown id `UNKNOWN_ASSET`; no flood `NO_FLOOD`.

## F-G1 [Medium] Registering the generator asset creates no power capacity/fuel/auto-transfer

**Evidence (source-verified).** The bridge the prompt requires DOES exist: `generatorInfrastructureFactor` (`power-system.ts` 112-123) reads registered `generator` assets and returns 0 when any is `failed` or `conditionPct <= 20`; `generatorUsable` (124-141) and `powerAvailable` (155-164) consume it, and `advancePowerNight` (232-281) burns `GENERATOR_BURN_L_PER_KW_NIGHT = 0.05` L/kW-night. But `register_infrastructure_asset` (`infrastructure.ts` 158-176) only calls `addInfrastructureAsset`; it never calls `installGenerator` (`power-system.ts` 322-366). Capacity, fuel and `autoTransfer` come from the `generator_auto_transfer` automation asset; `refuel_generator` (`infrastructure.ts` 59.99) targets `extendedSystems.power`, not the asset. A registered generator with no power seam provides no backup power.

**Fix.** In `register_infrastructure_asset` (`tools/registry/infrastructure.ts`), when `kind === 'generator'`, call `installGenerator` with published kW/fuel or add a binding tool; disclose the requirement in the registration response.

**Regression.** + register generator + install transfer switch + refuel -> `powerAvailable` true during a seeded outage, fuel burns at 0.05 L/kW-night, low-reserve alert at <2 nights; - a failed generator asset -> `generatorUsable` false with `get_power_status`.

## F-06 [Low] Schema over-advertisement and stale/divergent helpers

**Evidence.** No hand-written infrastructure schema; fallback `register_infrastructure_asset` lists ignored `conditionPct`/`dueDay`/`repairCostCents` (tool 166-171). `infrastructureAssetNavCents` (`infrastructure-service.ts` 299-305) uncalled; `STRUCTURE_DAMAGE_EVENT_IDS` uncalled.

**Fix.** Mark ignored keys read-only; delete/align divergent helper; delete/wire event-id constant.

**Regression.** + provider rejects forged `dueDay`; - valid kind/assetId dispatches.

## F-07 [Medium] Registration creates an immediate NAV/cash asymmetry

**Evidence.** Register at condition 80 (`infrastructure.ts` 162); NAV prices `basis*condition/100` (`scoring-nav-helpers.ts` 35-48) with 100,000c basis — cash -100,000c, NAV +~80,000c.

**Fix.** Register at condition 100 or price opening NAV at paid basis; document basis.

**Regression.** + NAV asset equals cash; - duplicate id rejected with no cash/NAV change.

## Re-verification / now-fixed items

- **None.** Every finding re-derived from current source remains present.
- **Refinement, not a fix:** the condition-to-power bridge (`generatorInfrastructureFactor`) is live, so F-G1 is narrowed to the registration-to-capacity/fuel seam. The prompt's "require the bridge to exist" is satisfied; the gap is that registration alone does not create the power record.
- Premise correction: live field-work consumer is `tools/registry/field-work-irrigation-gates.ts`; line numbers refreshed.
