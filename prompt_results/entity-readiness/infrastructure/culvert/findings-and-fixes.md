# Findings and fixes — `culvert`

All findings **source-verified** against current `src/` (direct reads, 2026-11-28); none runtime-probed. 0 Critical, 2 High, 5 Medium, 1 Low. Prior packs are **historical/committed-artifact**.

| ID | Sev | Class | Status | Summary |
|---|---|---|---|---|
| CUL-01 | High | source-verified | open | Live storms never damage the asset |
| CUL-02 | High | source-verified | open | Construct work orders cannot restore it; repair tool ignores order binding |
| CUL-03 | Medium | source-verified | open | Flood protection rejects culvert ids |
| CUL-04 | Medium | source-verified | open | Observation omits the asset; due/kind notices lack enabling tools |
| CUL-05 | Medium | source-verified | open | Due notice repeats nightly |
| CUL-06 | Medium | source-verified | open | Registration at 80% creates cash/NAV asymmetry |
| CUL-07 | Medium | source-verified | open | Drainage consequence only on tiled fields |
| CUL-08 | Low | source-verified | open | Divergent NAV helper + uncalled event-id constant |

## CUL-01 [High] Storm damage never reaches the asset

`applyStructureWeatherDamage` (`engine/infrastructure-assets.ts:1001-1116`) skips assets when `assetIds` and `fieldId` are both absent (1061-1067). Its only live caller `engine/events.ts:820-825` passes only `{eventId,severity,clock,seed}`. `STRUCTURE_DAMAGE_EVENT_IDS` (line 95) is uncalled; the live set is `events.ts#STORM_DAMAGE_EVENT_IDS`. The 40% cap never reaches a culvert. Flood does reach assets (`events.ts:847`).
- **Fix**: pass exposed `assetIds`/`fieldId` from `events.ts:820` and import `STRUCTURE_DAMAGE_EVENT_IDS`.
- **Positive**: seeded storm lowers condition by ≤40, stamps `lastStormDamageEventId`, reduces NAV once. **Negative**: replayed event id or unrelated-field asset unchanged.

## CUL-02 [High] Construct work-order path broken / mis-bindable

`applyInfrastructureConstruction` (`infrastructure-assets.ts:813-899`) is called by `repair_infrastructure_asset` (`tools/registry/infrastructure.ts:245-296`), but `createOperationWorkOrder` (`tools/registry-work-orders.ts:300-341`) requires a `structureId` and `applyFieldOperationCompletion` (`engine/crop-operations.ts:1216-1225`) dispatches only `construct_structure`. Registering a culvert creates no structure row. The repair tool accepts any completed `construct` order without checking the bound asset, so +10 condition is obtainable by misapplying another structure's order.
- **Fix**: add a `construct_infrastructure` effect keyed by `assetId`; dispatch it in `applyFieldOperationCompletion`; validate order binding in `repair_infrastructure_asset`.
- **Positive**: asset-bound construct job → +10, `failed:false`, one stamp, no second charge. **Negative**: replay → `NO_CONSTRUCT_REMAINING`; wrong structure → `PRECONDITION_FAILED`.

## CUL-03 [Medium] Flood protection rejects culvert ids

`protectAssetsFromFlood` (`infrastructure-assets.ts:1320-1385`) stamps assets, but `protect_flood_assets` (`tools/registry/infrastructure.ts:735-813`) builds `knownIds` from structures/machines only (745-748) → `UNKNOWN_ASSET`, and omits `protectedInfrastructureAssetIds` from data.
- **Fix**: append asset ids to `knownIds` and echo `protectedInfrastructureAssetIds`.
- **Positive**: sandbagging during flood protects the culvert for one exposure night. **Negative**: genuinely unknown id → `UNKNOWN_ASSET`; no flood without payment → `NO_FLOOD`.

## CUL-04 [Medium] Observation gaps

`projectInfrastructureView` (`engine/observe-views.ts:1270-1369`) has no asset array. `NOTICE_TOOL_BY_CODE` (`engine/observe-alerts.ts:2214-2316`) lacks `INFRASTRUCTURE_INSPECTION_DUE` and `INFRASTRUCTURE_FAILED_CULVERT`; `buildObservation` uses only `noticeEnablingTool(notice.code)` (`observe-views.ts:2760`), ignoring notice-carried enabling tools.
- **Fix**: add an assets projection; add the due/prefix notice rules or honour `notice.enablingTool`.
- **Positive**: due/failed notices disclose enabling tools and observation shows the culvert. **Negative**: healthy on-time asset publishes none.

## CUL-05 [Medium] Due notice repeats nightly

`advanceInfrastructureNight` (`infrastructure-assets.ts:1681-1686`) reflags due-but-uninspected assets each night with a fresh `uniqueNoticeId` (1710-1713); no `lastDueNoticeYearIndex` field exists (157-182).
- **Fix**: add `lastDueNoticeYearIndex?: number`, suppress repeats within a year, clear on inspection.
- **Positive**: one due notice/year. **Negative**: inspection on day 120 suppresses further notices that year.

## CUL-06 [Medium] Registration cash/NAV asymmetry

Tool registers at condition 80 (`infrastructure.ts:162`) while NAV prices `basis × condition/100` (`engine/scoring-nav-helpers.ts:35-48`, basis 100,000c). Cash −100,000c, NAV bucket +~80,000c.
- **Fix**: register at 100 or price opening NAV at paid basis; document in `lat.md/scoring.md`.
- **Positive**: NAV equals cash spent. **Negative**: duplicate id rejected with no posting.

## CUL-07 [Medium] Drainage consequence only on tiled fields

`applyInfrastructureServiceDerates` (`infrastructure-service.ts:226-242`) writes `field.drainage.assetServiceFactor` only when `field.drainage !== undefined` (232). The 0.55 failure floor (156) is consumed by `engine/tile-drainage.ts:187` only through that seam.
- **Fix**: add a general `field.infrastructureServiceFactor` or require a tiled field at registration.
- **Positive**: failed culvert on tiled field derates to 0.55; repair restores 1. **Negative**: no matching asset leaves factors at 1.

## CUL-08 [Low] Divergent NAV pricer / dead event constant

`infrastructure-service.ts#infrastructureAssetNavCents:306-312` has no value caller; `scoring.ts:557` uses `scoring-nav-helpers.ts#infrastructureAssetNavValueCents:35-48`. `STRUCTURE_DAMAGE_EVENT_IDS` is uncalled.
- **Fix**: delegate/delete the helper; wire or delete the constant.
- **Positive**: both helpers agree for healthy/worn/failed assets. **Negative**: absent seam contributes zero in both bases.

## Now-fixed / premise corrections

- **RESOLVED**: scheduler field-block now names failed asset ids/kinds and `repair_infrastructure_asset` (`scheduler/index.ts:826-862`).
- **RESOLVED**: fallback schema no longer lists ignored `conditionPct`/`dueDay`/`repairCostCents` (`input-schema-fallbacks.ts:174`); handler echoes them (`infrastructure.ts:167-171`).
- Premise correction: live field-work consumer is `tools/registry/field-work-irrigation-gates.ts`.
- No runtime probe was executed.
