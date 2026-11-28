# Stage 3 — Readiness visibility

**Status: PARTIAL.** Readiness reaches the view but items are not actionable.
*Evidence: source-verified.*

`lat.md/tools.md#Observations` promises a readiness view with role/skill/fatigue per hand
and per-herd care-due reasons. (committed-artifact)
`CrewReadinessObservation` (`observe.ts:1023-1040`) reports `workerId`, `role`, `skill`,
`fatigue`, `certifications`, `qualifiedOperations`, `managerId` but no `enablingTool`.
`HerdCareObservation` (`observe.ts:1172+`) reports `due`, `neglected`, `withdrawalTicks`
and disease info but no `enablingTool`. The readiness slice is built in
`observe-views.ts` and assigned at `observe.ts:2694`. *source-verified.*

Fix: add optional `enablingTool` to both item types and populate from the same tool-code
maps used by alerts (`observe-alerts.ts#NOTICE_TOOL_BY_CODE`,
`salesAlertEnablingTool`), validated with `validateRegisteredToolReference`.
