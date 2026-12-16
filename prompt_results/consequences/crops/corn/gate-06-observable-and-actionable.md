# Gate 6 — Observable and actionable (corn)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- `get_field_status` and `buildObservation` (`src/farmbench/engine/observe.ts`) publish the stand stage/GDD, yield limiters with the settlement helper that produced each share (`harvestExplainView`, `src/farmbench/engine/observe-views.ts`), `qualitySplit` and `pollinationPct` where applicable.
- Planting-window deadlines (`plantingWindowDeadlines`, `src/farmbench/tools/work-order-planning.ts:306`) name `plant_field` as `enablingTool`, carry late tiers and `get_replant_advice`.
- Frost, pest and storage alerts come from `observe-alerts.ts` and `pestObservationAlerts` (`src/farmbench/engine/pests.ts`); `noticeEnablingTool`/`resolveEnablingTool` guarantee hints resolve to registered tools (`src/farmbench/engine/enabling-tool-integrity.ts`).
- Advisory vs settlement numbers are separated by `ObservationBasis`: the flowering forecast is advisory and never books work (`predictedFloweringDayFor`), while settlement reads persisted quality.

Gap: because no corn unharvested marker exists, no next-season unharvested alert fires for corn; the agent sees the standing field only through field status. Enabling tools named above resolve.

Evidence: source-verified.
