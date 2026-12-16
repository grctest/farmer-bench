# Gate 6 — Observable and actionable (pumpkin)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- `get_field_status`/`buildObservation` show stage/GDD, limiters, quality split and `pollinationPct` (pumpkin is pollinated; `harvestExplainView`, `src/farmbench/engine/observe-views.ts`).
- Planting-window deadlines name `plant_field` and `get_replant_advice` (`src/farmbench/tools/work-order-planning.ts:306`); the pumpkin soil-gate provenance is published (`work-order-planning.ts:240-245`).
- Frost/holding and pest alerts flow through `observe-alerts.ts` and storage notices; enabling-tool hints resolve (`noticeEnablingTool`, `src/farmbench/engine/enabling-tool-integrity.ts`).
- Unharvested pumpkin is surfaced next season through the carry-over marker path (`src/farmbench/engine/scheduler/carry-over.ts`).
- Advisory projections are labelled non-settlement (`ObservationBasis`).

Gap: no dedicated pollination alert naming `manage_bees` was found during bloom. Evidence: source-verified.
