# Gate 6 — Observable and actionable (soybean)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- `get_field_status`/`buildObservation` publish stage/GDD, yield limiters with their settlement helper, quality split and `pollinationPct` (soybean is pollinated; `harvestExplainView`, `src/farmbench/engine/observe-views.ts#harvestExplainView`).
- Planting-window deadlines name `plant_field` and `get_replant_advice` (`src/farmbench/tools/work-order-planning.ts:306`); canola-specific crust alert exists via `canolaCrustAlertDeadlineRunDay` (not soybean).
- Pollination/heat, pest and grain/storage alerts flow through `observe-alerts.ts`, `pestObservationAlerts` and storage heating notices; enabling-tool hints are validated (`noticeEnablingTool`, `src/farmbench/engine/enabling-tool-integrity.ts`).
- Advisory forecasts are labelled non-settlement (`ObservationBasis`), while settlement reads persisted lot truth.

Gap: no next-season unharvested alert for soybean (marker absent). Evidence: source-verified.
