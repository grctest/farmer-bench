# Gate 6 — Observable and actionable (alfalfa)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- `get_field_status`/`buildObservation` show stage/GDD, limiters and quality split (`src/farmbench/engine/observe.ts`, `harvestExplainView`).
- Seeding deadline and replant advice are published through `plantingWindowDeadlines` (`src/farmbench/tools/work-order-planning.ts:306`).
- Storage/bin-heat alerts flow through storage notices (`siloHeatingRisk`); enabling-tool hints resolve (`noticeEnablingTool`, `src/farmbench/engine/enabling-tool-integrity.ts`).
- Stand-age value is visible through `perennialStandValueCents` (`src/farmbench/engine/crop-valuation.ts:70`) in NAV.
- Advisory projections are labelled non-settlement (`ObservationBasis`).

Gap: no next-season unharvested alert (marker absent); no dedicated cutting-window alert verified. Evidence: source-verified.
