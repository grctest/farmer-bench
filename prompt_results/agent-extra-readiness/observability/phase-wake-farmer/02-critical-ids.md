# Stage 2 - Critical ids

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.
**Contracts:** `lat.md/runner-internals.md#Phase control and reflection` ("`criticalAlertIds` promotes critical alerts"), `lat.md/engine-support.md#Zones and spatial readers`.

## What works

- `src/farmbench/runner/phase-controller.ts#criticalAlertIds` is a thin projection: `criticalWakeAlerts(state).map((alert) => alert.id)` (phase-controller.ts 61-63). It is not dead - its live callers are the two `wakeReason` constructions in `src/farmbench/runner/phase-advance.ts#advanceSleepDays` (phase-advance.ts 300-303 for the immediate wake, 342-345 for a morning wake).
- The ids are the same ids the observation shows: `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` maps `ZoneAlert.id` straight into `AlertObservation.id`, so a `wakeReason.alertIds` entry can be matched to an alert in `get_observation`.
- The wake decision and the reported ids use the same predicate (`criticalWakeAlerts`), so the ids cannot disagree with the decision within one state.

## What is broken or missing

- **F13 - The wake record is ids only.** `SleepWakeReason.critical_alert` carries `alertIds: string[]` (phase-controller.ts 30-33); no type, message, severity, enabling tool or deadline. An agent that wakes mid-season must spend a read round to find out what fired, and a post-hoc auditor cannot tell from the id alone which tool resolves it.
- **F09 - "Wake-worthy" has three different definitions in the tree.** The real wake predicate is `isWakeWorthy` (critical zone/pen or any withdrawal). `src/farmbench/providers/prompt.ts#isCriticalAlert` (prompt.ts 270-276) and `src/farmbench/runner/dispatcher-transcript.ts#decisionCriticalPreview` (dispatcher-transcript.ts 181-221) both call `high`/`critical` severity "wake-worthy" for prompt and result truncation. The comment-level terminology is inconsistent with the sleep behavior, and the agent's critical-tier context preservation does not imply a wake.
- **F01 / F02 feed this stage:** the `ZONE_STRESS_ALERT` member can never reach `critical` (F01), and `WITHDRAWAL_ACTIVE` is permanent after one scoped treatment (F02), so the id list is either empty or stuck on the same withdrawal id.
- There is no configurable critical set. `isWakeWorthy` hard-codes the three alert types, so an operator cannot widen or narrow the wake list per stance, difficulty or season without a code change.

## Fixes

- Carry structured records in `SleepWakeReason`: `{ id, type, severity, message, enablingTool, deadlineDay? }` from the same `ZoneAlert` objects already computed.
- Rename the prompt/truncation notion to "context-critical" or reuse `isWakeWorthy` so one term has one meaning.
- Fix the producers behind F01/F02 before treating the id list as evidence.
- If configurability is intended, move the wake set into the ruleset or stance instead of `isWakeWorthy`.
