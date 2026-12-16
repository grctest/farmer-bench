# Gate 6 — Observable and actionable (dry_bean)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- `get_field_status`/`buildObservation` show stage/GDD, limiters and quality split (`src/farmbench/engine/observe.ts`, `harvestExplainView`).
- Pod-shatter alert: `observe-alerts.ts` calls `dryBeanPodShatterLb` (line 1487) to publish the loss, giving a deadline-driven warning before harvest.
- Fungicide window: `CROP_SPRAY_WINDOWS` publishes the dry-bean window relative to predicted flowering and `cropSprayWindowAlert` raises `spray_field` only inside the open window at action pressure (`src/farmbench/engine/pests.ts`, per `lat.md/crops.md:98`).
- Planting deadlines name `plant_field` and `get_replant_advice` (`src/farmbench/tools/work-order-planning.ts:306`).
- Storage/dryer/bin heat alerts flow through storage notices; enabling-tool hints resolve (`noticeEnablingTool`, `src/farmbench/engine/enabling-tool-integrity.ts`).
- Advisory projections are labelled non-settlement (`ObservationBasis`).

Evidence: source-verified.
