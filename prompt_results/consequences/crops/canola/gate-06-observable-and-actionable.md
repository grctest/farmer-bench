# Gate 6 — Observable and actionable (canola)

Verdict: **Pass (source-derived; not re-probed).**

- `get_field_status`/`buildObservation` show stage/GDD, limiters and quality split, plus `pollinationPct` (canola is pollinated; `harvestExplainView`, `src/farmbench/engine/observe-views.ts`).
- Canola has a crop-specific crust/replant alert deadline converted from its final planting date: `canolaCrustAlertDeadlineRunDay` (`src/farmbench/engine/observe-alerts.ts`).
- Planting-window deadlines name `plant_field` and `get_replant_advice` (`src/farmbench/tools/work-order-planning.ts:306`).
- Pollination, pest, shatter and storage-heat alerts flow through `observe-alerts.ts`, `pestObservationAlerts` and storage notices; enabling-tool hints resolve (`noticeEnablingTool`, `src/farmbench/engine/enabling-tool-integrity.ts`).
- Advisory forecasts are labelled non-settlement (`ObservationBasis`).

Gap: no next-season unharvested alert (marker absent). Evidence: source-verified.
