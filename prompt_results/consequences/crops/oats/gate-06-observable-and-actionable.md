# Gate 6 — Observable and actionable (oats)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- `get_field_status`/`buildObservation` disclose stage/GDD, limiters with the settlement helper, quality split and pollination where applicable (`src/farmbench/engine/observe.ts`, `harvestExplainView`).
- Planting-window deadlines name `plant_field` and `get_replant_advice` (`src/farmbench/tools/work-order-planning.ts:306`).
- Frost, drought stress, wet-harvest and storage-heat alerts flow through `observe-alerts.ts`, `pestObservationAlerts` and storage notices; enabling-tool hints resolve (`noticeEnablingTool`, `src/farmbench/engine/enabling-tool-integrity.ts`).
- Advisory forecasts are labelled non-settlement (`ObservationBasis`); settlement reads persisted lot truth.

Gap: no next-season unharvested alert (marker absent); no oats-specific crust alert (only canola has `canolaCrustAlertDeadlineRunDay`). Evidence: source-verified.
