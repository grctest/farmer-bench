# Stage 1 — Orientation

**Question:** does the agent see irrigation-system presence, winterisation status and the deadline?

## What works

- `buildObservation` now publishes a `winterisation` view with `deadlineDay`, `dueCount`, `burstCostEstimateCents`, `forecastMinC` and `freezeRiskTonight` (`src/farmbench/engine/observe-views.ts:1119-1137`), populated from `winterisationStatus` and `BURST_PIPE_REPAIR_COST_CENTS` (`water-rights.ts:561,564,582`). This closes the prior audit's top finding (no observation at all).
- A registered `get_winterisation_status` tool reports per-field `winterised`, `overdue`, `dueDay`, `daysUntil`, `winterisedDay`, `burstActive` and an enabling tool that switches between `repair_burst_pipe` and `winterise_irrigation` (`src/farmbench/tools/registry/infrastructure.ts:335-356`).
- `hasIrrigationSystem` (`src/farmbench/engine/water-rights.ts:715+`) correctly gates on a water right or tracked pivot, so dryland fields are excluded.
- Fallback schemas carry `winterised`, `winterisation`, `winterise_irrigation`, `repair_burst_pipe`, `field_id` keys.

## What is broken / missing for an agent

- `winterisation.dueCount` is a farm-wide aggregate; the per-field detail lives only in the `get_winterisation_status` tool. An agent that does not call that tool cannot tell *which* field is overdue from the daily observation alone.
- No named deadline with `enablingTool: 'winterise_irrigation'` appears in the observation `deadlines` list (the view is a separate block). The enabling tool is only in `get_winterisation_status`.

## How to fix

Add one `namedDeadline` per un-winterised irrigated field in `buildObservation` with `day: WINTERISATION_DEADLINE_DAY`, `enablingTool: 'winterise_irrigation'` and `fieldId`, and a `winterisationAlerts()` source that warns from day 270 and reports overdue/burst fields.

**Docs:** `lat.md/land-water.md#Irrigation hazards and frost`, `lat.md/tools#Observations`.
