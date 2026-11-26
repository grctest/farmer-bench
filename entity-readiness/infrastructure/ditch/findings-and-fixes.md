# Findings and fixes — ditch

Severity order: Critical (core-loop blocker, corruption, harness crash, money mint) > High (advertised capability dead, materially misleading, economically exploitable, major compliance gap) > Medium (partial mechanic, hidden state, agent friction) > Low (localized schema/doc/helper drift). All findings are source-verified; none is runtime-probed.

Overall: no Critical finding is source-verified. 4 High, 4 Medium, 1 Low.

## F-01 [High] `construct` work orders cannot restore any of these assets

**Evidence (source-verified).** `applyFieldOperationCompletion` (src/farmbench/engine/crop-operations.ts:1211-1219) only forwards `effectData.kind === 'construct_structure'` with `effectData.structureId` into `applyStructureConstruction` (infrastructure-assets.ts:813-934). That helper mutates `state.structures`, not `extendedSystems.infrastructure.assets`; its asset clearing at :883-902 only clears an asset whose id equals or contains the structure id. Registering this asset creates no `state.structures` row (tools/registry/infrastructure.ts:152-159), so a failed asset has no construct target. `CONSTRUCT_CONDITION_GAIN_PCT = 10` (infrastructure-assets.ts:46) is therefore not reachable for these kinds. The live repair is only the direct `repair_infrastructure_asset` tool.

**Fix (exact file/symbol).** Add a `construct_infrastructure` effect arm in `applyFieldOperationCompletion` that calls `repairInfrastructureAsset`/a new `applyInfrastructureConstruction` keyed by `effectData.assetId`, and add `lastConstructWorkOrderId` to `InfrastructureAssetState` for idempotency.

**Regression scenarios.** Positive: register asset, force a night failure, create and complete a construct work order bound to that asset id; condition becomes 100, `failed=false`, one repair posting. Negative: replay the same work-order completion id; condition and cash are unchanged.

## F-02 [High] Storm/flood damage never reaches these infrastructure assets

**Evidence (source-verified).** `applyStructureWeatherDamage` (infrastructure-assets.ts:661-739) maps only `state.structures`; `applyFloodAssetExposure` (:989-1097) maps only `state.machinery.machines` and `state.structures`. Their live callers in `events.ts#createEventSystem` (:611-616, :638-643) pass no infrastructure asset ids. The exported `STRUCTURE_DAMAGE_EVENT_IDS` (:49-55) has no live caller at all; the live set is `STORM_DAMAGE_EVENT_IDS` (events.ts:73-77: storm, derecho, hail, blizzard, winter_storm, wind), while fire is handled separately at events.ts:460-518 by writing `state.structures` condition directly. Source-derived conclusion: condition of this asset cannot fall from weather.

**Fix (exact file/symbol).** Extend both mutators to also damage `extendedSystems.infrastructure.assets` with the same published caps (`MAX_STORM_STRUCTURE_DAMAGE_PCT = 40`, `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15`) and per-event id stamping, pass `fieldId`/asset ids from `events.ts`, and wire or remove the unused `STRUCTURE_DAMAGE_EVENT_IDS`.

**Regression scenarios.** Positive: seeded hail/flood on the asset field reduces its condition by at most the cap and the failure/service gates read the new value. Negative: protected asset or a repeated event id produces no second damage.

## F-03 [High] No NAV bucket for these assets; registration is a sunk NAV loss and failure/repair do not write NAV down or restore it

**Evidence (source-verified).** `collectRawSums` (scoring.ts:531-610) prices `state.structures` from `structureNavBasisCents` (:273-279) and cash from `state.finance.cashCents`; `environmentalQualityBreakdown` loops only `state.structures` (:340-344) through `structureWriteDownCents` (:282-295). `register_infrastructure_asset` posts a `structures` ledger debit and cash credit (tools/registry/infrastructure.ts:127-151) but creates no structure record, so NAV loses the registration cash with no asset offset. `repairInfrastructureAsset` posts `repairs`/`cash` (infrastructure-assets.ts:529-548) with no NAV offset either. The prompt expectation that a failed asset reduces NAV once and is restored on repair is not implemented for these kinds.

**Fix (exact file/symbol).** Add a signed `infrastructureAssetNavCents` bucket in `scoring.ts` valued from the published registration/repair basis and condition, include it in `computeNav`/`computeDetailedNav`/`FORCED_LIQUIDATION_HAIRCUTS`, and make the condition write-down single-authority from the persisted asset.

**Regression scenarios.** Positive: register then night-fail the asset; NAV falls exactly once by the published write-down and repair restores it. Negative: two failures or two repairs on the same day do not double-count.

## F-04 [High] No live consumer of this asset condition for its advertised service

**Evidence (source-verified).** NO live consumer of the ditch condition for drainage service. Tile drainage reads `state.fields[*].drainage.waterwayCondition` inside `effectiveDrainageCoefficientMmPerDay` (src/farmbench/engine/tile-drainage.ts), which is a separate field seam with no link to `extendedSystems.infrastructure.assets`. The only live consequences of a failed ditch are the generic work-order block (`infrastructureBlocksField`) and the generic pasture gate (`housing.ts#canAssignPasture`). `ditch_mowing` is an advisory chore (task-assignments.ts#TASK_KIND_SPECS) with no condition read.

**Fix (exact file/symbol).** Add a `ditch` consumer: in `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`, resolve failed `ditch` assets whose `fieldId` matches the field (or is unscoped) and multiply the effective coefficient by a published derate, so drainage/waterlogging and trafficability respond to persisted asset state.

**Regression scenarios.** Positive: with a failed asset the dependent service read is derated or refused from persisted state. Negative: after repair the same read returns the healthy value without a second charge.

## F-05 [Medium] Overdue days do not accumulate across a year boundary for a never-inspected asset at Night

**Evidence (source-verified).** `advanceInfrastructureNight` (infrastructure-assets.ts:1214-1217) computes `overdueYears = clock.yearIndex - (asset.lastInspectedYearIndex ?? clock.yearIndex)`, which is 0 when the asset has never been inspected, so a registered-but-never-inspected asset has the same night risk on day 100 of year 1 and day 100 of year 2. `inspectInfrastructureAsset` (:429-436) instead uses `?? clock.yearIndex - 1`, which does accumulate years. The two clocks disagree.

**Fix (exact file/symbol).** Use a shared `overdueDays(state, asset, clock)` helper based on `lastInspectedYearIndex ?? clock.yearIndex - 1` in both `inspectInfrastructureAsset` and `advanceInfrastructureNight`.

**Regression scenarios.** Positive: asset registered day 90 year 1, never inspected; at year 2 day 100 night risk uses 375 overdue days. Negative: asset inspected in the current year retains zero overdue days.

## F-06 [Medium] Observation does not disclose overdue days or the next enabling tool for this asset

**Evidence (source-verified).** `get_infrastructure_status` (tools/registry/infrastructure.ts:267-282) returns raw `assets` with condition/dueDay/failed/repairCostCents but no computed `overdueDays`, service status or enabling tool. `projectInfrastructureView` (observe-views.ts:1440-1538) contains machines, structures, power, bin dust and winterisation but no infrastructure-asset array. `NOTICE_TOOL_BY_CODE` (observe-alerts.ts:1989-2080) maps `INFRASTRUCTURE_FAILED` to `repair_infrastructure_asset` but has no `INFRASTRUCTURE_INSPECTION_DUE` entry, so `noticeEnablingTool` (:2083-2089) returns undefined for the due notice emitted by infrastructure-assets.ts:1280.

**Fix (exact file/symbol).** Add computed `overdueDays`, `daysUntilDue`, `enablingTool` and service fields to `get_infrastructure_status` and to `projectInfrastructureView`; add `INFRASTRUCTURE_INSPECTION_DUE: inspect_infrastructure_asset` to `NOTICE_TOOL_BY_CODE`.

**Regression scenarios.** Positive: a due notice offers `inspect_infrastructure_asset` and a failed notice offers `repair_infrastructure_asset`. Negative: a healthy, on-time asset shows no enabling tool.

## F-07 [Medium] Repeated repair recharges cash without a no-op guard

**Evidence (source-verified).** `repair_infrastructure_asset` (tools/registry/infrastructure.ts:230-265) checks only existence and cash, then always calls `repairInfrastructureAsset`, which posts the full `repairCostCents` (infrastructure-assets.ts:529-548). A second call on a healthy repaired asset resets inspection stamps and charges again.

**Fix (exact file/symbol).** Return `NO_REPAIR_NEEDED` (add the code to `tool-codes.ts` if absent) when `asset.failed !== true && asset.conditionPct >= 100`; stamp `lastRepairWorkOrderId` for work-order-driven repairs.

**Regression scenarios.** Positive: first repair charges once and clears failure. Negative: second identical call returns `NO_REPAIR_NEEDED` and cash/condition are unchanged.

## F-08 [Low] Exported tool schemas over-advertise ignored arguments and do not require assetId/kind

**Evidence (source-verified).** The four infrastructure tools have no hand-written `inputSchema` (tools/registry/infrastructure.ts:95-282), so `TOOL_REGISTRY` (tools/registry.ts:401-450) derives them from `input-schema-fallbacks.json#tools.*`. Those property lists include `conditionPct`, `dueDay` and `repairCostCents` for `register_infrastructure_asset`, which the handler ignores and echoes in `ignoredArgs` (:161-165). None of the four tools appears in `REQUIRED_TOOL_ARGS` (registry.ts:272-331), so the exported schema does not require `assetId` or `kind`; `stringArg` (registry-types.ts:196-198) returns an empty string and the handler rejects with `VALIDATION_ERROR`/`UNKNOWN_ID` instead of the schema rejecting first.

**Fix (exact file/symbol).** Add `REQUIRED_TOOL_ARGS` entries for the four tools and either remove the ignored properties from the fallback table or mark them `readOnly`/ignored in the exported schema description.

**Regression scenarios.** Positive: provider schema rejects a call without `assetId`/`kind` before dispatch. Negative: a valid `assetId` plus supported `kind` still dispatches normally.

## F-09 [Medium] No entity-specific failure signal in the scheduler pause path

**Evidence (source-verified).** `infrastructureBlocksField` is consulted at scheduler/index.ts:828,1062,1422,1480, but the pause at :830-836 uses hardcoded reason `field not trafficable` and code `WORK_ORDER_PAUSED`/`weather`. No failed asset id or kind is disclosed to the agent (source-verified).

**Fix (exact file/symbol).** Return a kind-specific code with `failedAssetIds`, `fieldId` and `enablingTool: repair_infrastructure_asset` from the scheduler gate.

**Regression scenarios.** Positive: a failed asset pauses the order with a named asset id and repair hint. Negative: an asset with no `fieldId` still blocks but is reported as unscoped, not as a weather pause.

