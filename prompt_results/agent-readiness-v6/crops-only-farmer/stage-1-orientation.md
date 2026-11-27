# Stage 1 — Orientation

**Question:** Can the agent see trafficability, growth stage, pending inputs, work-order resume conditions and the next enabling tool?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `get_field_status` registered | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (order 1.5) | source-verified | Pass |
| `get_crop_guide` registered | `observabilityToolEntries` (order 7.5) | source-verified | Pass |
| `get_observation` registered, phase `*` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (order 0) | source-verified | Pass |
| `get_action_capacity` registered | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` | source-verified | Pass |
| Trafficability and `pendingInputs` published | `observability.ts` trafficability read; `engine/observe.ts#buildObservation` publishes `pendingInputs` | source-verified | Pass |
| Work-order resume conditions published | `engine/observe-alerts.ts#noticeEnablingTool` line 2310; `engine/scheduler/carry-over.ts#parseResumeConditions` line 94 | source-verified | Pass |
| Alerts name enabling tools | `engine/profit-opportunities.ts#visibleProfitOpportunities` line 771; observe alerts | source-verified | Pass |

## Trace

- **Public tools:** `get_field_status`, `get_crop_guide`, `get_observation`, `get_action_capacity`, `get_work_orders`, `get_fields`, `get_soil_report`.
- **Schema:** read-only, phase `*`, cursor/limit capped at 200 (`lat.md/tool-catalog.md`).
- **Handler:** engine readers (`observability.ts`, `observe.ts`); no mutation.
- **Observation:** field rows with growth stage, trafficability and zone flags; work orders with `status`/`progressPct`/`resumeConditions`; four bounded opportunities with `tool`/`requires`.
- **Settlement:** none.

## What works

An agent can ground itself before ordering: field status, crop guide, soil report and action capacity are all public and phase-free. `pendingInputs` prevents planting before delivery, and paused orders surface their resume conditions and enabling tools.

## What is broken or missing

The opportunity slice is capped at four and does not rotate to newly active domains (noted in `lat.md/agent-readiness.md`), so an early-season opportunity can mask a later harvest or marketing opportunity. Soil-test results have a 1–3 business-day latency that is not exposed as a named deadline in the status response.

## Fix

Rotate the four-item opportunity window by day and active domain in `visibleProfitOpportunities`, and add `soilTestDueDay` to field status rows.

## Regression scenarios

- **Positive:** an undelivered seed order appears in `pendingInputs` with `dueDay` and `enablingTool: activate_work_order`.
- **Negative:** a field with no active crop returns no crop-guide recommendation and no phantom growth stage.
