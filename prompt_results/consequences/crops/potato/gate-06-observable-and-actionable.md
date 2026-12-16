# Gate 6 — Observable and actionable (potato)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- `get_field_status`/`buildObservation` show stage/GDD, limiters and quality split (`src/farmbench/engine/observe.ts`, `harvestExplainView`).
- Blight window: `CROP_SPRAY_WINDOWS` publishes the potato fungicide window relative to predicted flowering and `cropSprayWindowAlert` raises `spray_field` only inside the open window at action pressure (`src/farmbench/engine/pests.ts`, per `lat.md/crops.md:98`).
- Planting-window deadlines name `plant_field` and `get_replant_advice` (`src/farmbench/tools/work-order-planning.ts:306`).
- Cure/cellar and bin-heat alerts flow through storage status and notices; enabling-tool hints resolve (`noticeEnablingTool`, `src/farmbench/engine/enabling-tool-integrity.ts`).
- Advisory projections are labelled non-settlement (`ObservationBasis`).

Gap: no next-season unharvested alert (marker absent); machine-scope alert coverage was not verified at runtime. Evidence: source-verified.
