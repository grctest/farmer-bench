# Gate 6 — Observable and actionable (sorghum)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- `get_field_status`/`buildObservation` show stage/GDD, limiters, quality split; `waterStressKyDiagnostics` (`src/farmbench/engine/agronomy.ts`) publishes the Ky readout so drought response is observable.
- Planting-window deadlines name `plant_field` and `get_replant_advice` (`src/farmbench/tools/work-order-planning.ts:306`).
- Frost, heat, pest and storage alerts flow through `observe-alerts.ts`, `pestObservationAlerts` and storage notices; enabling-tool hints resolve (`noticeEnablingTool`, `src/farmbench/engine/enabling-tool-integrity.ts`).
- Advisory forecasts are labelled non-settlement (`ObservationBasis`).

Gap: no next-season unharvested alert (marker absent). Evidence: source-verified.
