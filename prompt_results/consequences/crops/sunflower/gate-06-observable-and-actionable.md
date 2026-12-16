# Gate 6 — Observable and actionable (sunflower)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- `get_field_status`/`buildObservation` show stage/GDD, limiters with their settlement helper, quality split and `pollinationPct` (sunflower is pollinated; `harvestExplainView`, `src/farmbench/engine/observe-views.ts`).
- Planting-window deadlines name `plant_field` and `get_replant_advice` (`src/farmbench/tools/work-order-planning.ts:306`).
- Head-rot/pest, frost, pollination and storage-heat alerts flow through `observe-alerts.ts`, `pestObservationAlerts` and storage notices; enabling-tool hints resolve (`noticeEnablingTool`, `src/farmbench/engine/enabling-tool-integrity.ts`).
- Advisory forecasts are labelled non-settlement (`ObservationBasis`).

Gap: no next-season unharvested alert (marker absent). Evidence: source-verified.
