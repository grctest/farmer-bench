# Gate 6 — Observable and actionable (winter_wheat)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- Field status/observation disclose stage/GDD, vernalization-relevant state, limiters and quality split via `get_field_status`/`buildObservation` (`src/farmbench/engine/observe.ts`, `harvestExplainView` in `src/farmbench/engine/observe-views.ts`).
- Planting-window deadlines name `plant_field` and `get_replant_advice` (`src/farmbench/tools/work-order-planning.ts:306`).
- Cross-year horizon disclosure: `requiredHorizonDays: 730` and a `harvestHorizonDaysForCrop(...) > 365` warning at planting (`src/farmbench/tools/registry-work-order-planting.ts:2219-2227`), so the agent learns before paying that a 365-day run cannot harvest.
- Fusarium/DON, sprout and storage-heat alerts flow through `observe-alerts.ts`, `donAdjustedMycotoxinRisk` and storage notices; enabling-tool hints resolve (`noticeEnablingTool`, `src/farmbench/engine/enabling-tool-integrity.ts`).

Gap: no dedicated un-met-vernalization alert was found beyond stage/quality visibility; no next-season unharvested alert (marker absent). Evidence: source-verified.
