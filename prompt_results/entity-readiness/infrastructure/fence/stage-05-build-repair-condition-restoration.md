# Stage 5 — Build, repair and condition restoration (`fence`)

**Verdict: Partially functional.** Evidence **source-verified**; runtime not re-probed.

**Evidence matrix**: direct repair `repairInfrastructureAsset` (`infrastructure-assets.ts:745-803`): Pass. Construction helper `applyInfrastructureConstruction` (813-899), gain 10 (92): Partial (FEN-02). Work-order creation requires `structureId` (`registry-work-orders.ts:300-341`): Fail. Completion dispatches only `construct_structure` (`crop-operations.ts:1216-1225`): Fail. Idempotency `lastConstructWorkOrderId`/`NO_REPAIR_NEEDED`: Pass.

**Complete trace**: `repair_infrastructure_asset` (`infrastructure.ts:227-331`, `assetId` + optional `work_order_id`) → with an order, requires `complete`/`construct` then calls the helper (+10, no second cash charge); otherwise checks health/cash and posts `repairs`/`cash` for 15,000c → state condition 100, `failed:false`, inspection stamps → no Night/work-order effect arm for non-structure assets (FEN-02) → invariants bound condition/failure dates → status tool offers repair → NAV and theft exposure restored. The repair tool never checks the order's bound asset, so an unrelated completed structure order grants free condition.

**Finding**: FEN-02 (High).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `infrastructureDueDay`, `advanceInfrastructureNight`, `lastDueNoticeYearIndex`. Theft consequence is live via `THEFT_UPLIFT_BY_ASSET.fence` and `theftExposureFactor`. No dispatcher probe, live provider, `bun test` or full suite was run.
