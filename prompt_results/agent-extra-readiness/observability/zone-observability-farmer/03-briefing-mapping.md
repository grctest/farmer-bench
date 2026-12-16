# Stage 3 - Briefing mapping

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts`
  (zone-observation.ts:36-52) maps each `ZoneAlert` to an `AlertObservation`
  keeping id, message (with `[type]` and `Cause: a <- b <- c`), severity,
  `requires` and optional `enablingTool`.
- The cause chain survives as text, and the alert type is embedded, so it is readable.
- It returns `[]` without zone/pen detail (the source loops over absent collections), which is the additive contract.
- The mapping is consumed by the alert fan-in in `src/farmbench/engine/observe.ts#buildObservation` (observe.ts:4678-4686).

## What is broken or missing

- Severity is lossy: `critical -> high`, `warn -> medium`, else `low`
  (zone-observation.ts:41-46). `AlertObservation.severity` has no `critical`,
  so the top severity cannot cross the boundary (see the cross-domain-alert audit).
- The cause chain is flattened to a string; no structured chain reaches the agent.
- `kind` is always `'event'` for every zone alert, so type distinctions survive only in the message.

## Fix

- Extend `AlertObservation` with `causeChain: string[]` and `zoneAlertType`, and preserve `critical` in the severity union.
