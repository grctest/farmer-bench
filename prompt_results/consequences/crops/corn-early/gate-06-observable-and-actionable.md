# Gate 6 — Observable and actionable (corn_early)

Verdict: **Partial (source-derived; not re-probed).**

- `get_field_status`/`buildObservation` (`src/farmbench/engine/observe.ts`) show stage/GDD, limiters and quality split; the flowering forecast is explicitly advisory (`predictedFloweringDayFor`).
- `plantingWindowDeadlines` (`src/farmbench/tools/work-order-planning.ts:306`) publishes the hybrid's own final date with `plant_field` as `enablingTool` and `get_replant_advice`.
- Frost/pest/storage alerts flow through `observe-alerts.ts` and `pestObservationAlerts`; enabling-tool hints resolve (`noticeEnablingTool`, `src/farmbench/engine/enabling-tool-integrity.ts`).

Gap: no alert specifically discloses a *lost frost-escape window* (the hybrid's value proposition). The window deadline is generic; there is no comparison alert against full-season corn, and no unharvested next-season alert. Evidence: source-verified.
