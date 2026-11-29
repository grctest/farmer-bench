# Findings and fixes — `lane`

All findings **source-verified** against current `src/` (direct reads, 2026-11-28); none runtime-probed. 0 Critical, 2 High, 5 Medium, 1 Low. Prior packs **historical/committed-artifact**.

| ID | Sev | Class | Status | Summary |
|---|---|---|---|---|
| LANE-01 | High | source-verified | open | Live storms never damage the asset |
| LANE-02 | High | source-verified | open | Construct work orders cannot restore it; repair tool ignores order binding |
| LANE-03 | Medium | source-verified | open | Flood protection rejects lane ids |
| LANE-04 | Medium | source-verified | open | Observation omits asset; due/kind notices lack enabling tools |
| LANE-05 | Medium | source-verified | open | Due notice repeats nightly |
| LANE-06 | Medium | source-verified | open | Registration at 80% creates cash/NAV asymmetry |
| LANE-07 | Medium | source-verified | open | Drainage consequence only on tiled fields |
| LANE-08 | Low | source-verified | open | Divergent NAV helper + uncalled event-id constant |

## LANE-01 [High] Storm damage never reaches the asset

`applyStructureWeatherDamage` (`engine/infrastructure-assets.ts:1001-1116`) skips assets when `assetIds`/`fieldId` are absent (1061-1067); its only live caller `engine/events.ts:820-825` passes only `{eventId,severity,clock,seed}`. `STRUCTURE_DAMAGE_EVENT_IDS` (95) is uncalled. The 40% cap never reaches lane condition. Flood does reach assets (`events.ts:847`).
- **Fix**: pass exposed `assetIds`/`fieldId` from `events.ts:820`; import `STRUCTURE_DAMAGE_EVENT_IDS`.
- **Positive**: seeded storm lowers condition by ≤40, stamps event id, reduces NAV once. **Negative**: replayed event id or unrelated field unchanged.

## LANE-02 [High] Construct work-order path broken / mis-bindable

`applyInfrastructureConstruction` (`infrastructure-assets.ts:813-899`) is reachable from `repair_infrastructure_asset` (`tools/registry/infrastructure.ts:245-296`), but `createOperationWorkOrder` (`registry-work-orders.ts:300-341`) requires a `structureId` and `applyFieldOperationCompletion` (`crop-operations.ts:1216-1225`) dispatches only `construct_structure`. Registering a lane creates no structure row. The repair tool accepts any completed `construct` order without checking its bound asset, granting +10 condition by misapplication.
- **Fix**: add `construct_infrastructure` effect keyed by `assetId`; dispatch in `applyFieldOperationCompletion`; validate binding in `repair_infrastructure_asset`.
- **Positive**: asset-bound job → +10, `failed:false`, one stamp, no second charge. **Negative**: replay → `NO_CONSTRUCT_REMAINING`; wrong structure → `PRECONDITION_FAILED`.

## LANE-03 [Medium] Flood protection rejects lane ids

`protectAssetsFromFlood` (`infrastructure-assets.ts:1320-1385`) stamps assets, but `protect_flood_assets` (`infrastructure.ts:735-813`) builds `knownIds` from structures/machines only (745-748) → `UNKNOWN_ASSET` and omits `protectedInfrastructureAssetIds`.
- **Fix**: append asset ids to `knownIds`; echo `protectedInfrastructureAssetIds`.
- **Positive**: sandbagging in a flood protects the lane one night. **Negative**: unknown id → `UNKNOWN_ASSET`; no flood without payment → `NO_FLOOD`.

## LANE-04 [Medium] Observation gaps

`projectInfrastructureView` (`observe-views.ts:1270-1369`) has no asset array. `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:2214-2316`) lacks `INFRASTRUCTURE_INSPECTION_DUE` and `INFRASTRUCTURE_FAILED_LANE`; `buildObservation` ignores notice-carried enabling tools (`observe-views.ts:2760`).
- **Fix**: add assets projection; add due/prefix notice rules or honour `notice.enablingTool`.
- **Positive**: due/failed notices disclose enabling tools; observation shows the lane. **Negative**: healthy on-time lane publishes none.

## LANE-05 [Medium] Due notice repeats nightly

`advanceInfrastructureNight` reflags due-but-uninspected assets each night (`infrastructure-assets.ts:1681-1686`) with a fresh `uniqueNoticeId` (1710-1713); no `lastDueNoticeYearIndex` field (157-182).
- **Fix**: add `lastDueNoticeYearIndex?: number`; suppress repeats within a year; clear on inspection.
- **Positive**: one due notice/year. **Negative**: inspection on day 150 suppresses further notices that year.

## LANE-06 [Medium] Registration cash/NAV asymmetry

Registers at condition 80 (`infrastructure.ts:162`) while NAV prices `basis × condition/100` (`scoring-nav-helpers.ts:35-48`, basis 100,000c). Cash −100,000c, NAV bucket +~80,000c.
- **Fix**: register at 100 or price opening NAV at paid basis; document in `lat.md/scoring.md`.
- **Positive**: NAV equals cash spent. **Negative**: duplicate id rejected with no posting.

## LANE-07 [Medium] Drainage consequence only on tiled fields

`applyInfrastructureServiceDerates` (`infrastructure-service.ts:226-242`) writes `field.drainage.assetServiceFactor` only when `field.drainage !== undefined` (232). The 0.75 failure floor (158) is consumed by `tile-drainage.ts:187` only through that seam. The machinery-access consequence of a failed lane is live through `infrastructureBlocksField` (stage 4) but does not replace a persisted service factor.
- **Fix**: add a general `field.infrastructureServiceFactor` or require a tiled field at registration.
- **Positive**: failed lane on tiled field derates to 0.75; repair restores 1. **Negative**: no matching asset leaves factors at 1.

## LANE-08 [Low] Divergent NAV pricer / dead event constant

`infrastructure-service.ts#infrastructureAssetNavCents:306-312` has no value caller; `scoring.ts:557` uses `scoring-nav-helpers.ts#infrastructureAssetNavValueCents:35-48`. `STRUCTURE_DAMAGE_EVENT_IDS` uncalled.
- **Fix**: delegate/delete the helper; wire or delete the constant.
- **Positive**: helpers agree for healthy/worn/failed assets. **Negative**: absent seam contributes zero in both bases.

## Now-fixed / premise corrections

- **RESOLVED**: scheduler field-block now names failed ids/kinds and `repair_infrastructure_asset` (`scheduler/index.ts:826-862`).
- **RESOLVED**: fallback schema no longer lists ignored registration keys (`input-schema-fallbacks.ts:174`); handler echoes them (`infrastructure.ts:167-171`).
- Premise correction: live field-work consumer is `tools/registry/field-work-irrigation-gates.ts`.
- No runtime probe was executed.
