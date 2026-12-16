# Gate 6 — Observable and actionable (sugar_beet)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- `get_field_status`/`buildObservation` show stage/GDD, limiters and quality split (`src/farmbench/engine/observe.ts`, `harvestExplainView`).
- Planting-window deadlines name `plant_field` and `get_replant_advice` (`src/farmbench/tools/work-order-planning.ts:306`).
- Clamp status is readable: `rootHoldingWindowStatus`/`rootHoldingDays` (`src/farmbench/engine/crop-quality.ts:361`) are published through storage status, with `protect_clamp` as the paid enabling action (`protectClampPaid`, `src/farmbench/tools/registry/storage.ts`).
- Frost, storage-heat and plow-obligation notices flow through `observe-alerts.ts` and carry-over; enabling-tool hints resolve (`noticeEnablingTool`, `src/farmbench/engine/enabling-tool-integrity.ts`).
- Advisory projections are labelled non-settlement (`ObservationBasis`).

Gap: no next-season unharvested alert (marker absent); defoliation-timing alert granularity not verified. Evidence: source-verified.
