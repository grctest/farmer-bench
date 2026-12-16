# Findings and fixes - observation, alerts and agent accountability

## Resolved since prior audit
No prior cross-system audit exists. Adjacent `animals/`, `crops/` and `equipment/` audits are historical only. Nothing to mark resolved.

No Critical, High or Medium findings.

## F-12-01 - Low - `critical` severity branch in `isCriticalAlert` is unreachable
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/providers/prompt.ts#isCriticalAlert` checks `alert.severity === 'high' || (alert.severity as string) === 'critical'`; `AlertObservation.severity` is `'low' | 'medium' | 'high'` (`src/farmbench/engine/observe-alerts.ts:4538`).
- **Effect**: dead defensive branch; no behavior bug.
- **Exact fix**: delete the cast branch or widen the severity type deliberately if a `critical` tier is added.
- **Negative regression**: a synthetic `critical` alert still ranks first if the type is widened; otherwise compile-time rejection.
- **Positive regression**: high/medium/low ordering unchanged.

## F-12-02 - Low - truncation retains only eight dropped critical alerts and eight warnings
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/providers/prompt.ts:227` `MAX_DROPPED_CRITICAL_ALERT_IDS = 8`; `#truncatePromptToFloor` slices dropped critical ids and warnings; `buildDayPrompt` slices `droppedCriticalEnablingTools` after dedupe.
- **Effect**: on an extreme day more than eight dropped critical alerts are represented only by counts; their enabling tools beyond eight distinct names are not listed.
- **Exact fix**: aggregate enabling tools from *all* dropped critical alerts before slicing (a Set over the full list), and publish the remainder as a count; keep the message cap.
- **Negative regression**: 20 dropped critical alerts -> every distinct enabling tool appears (or a count of omitted tools is published), never silently absent.
- **Positive regression**: a normal busy day retains all critical ids and tools.

## F-12-03 - Low - prompt-slice functions are module-private
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/providers/prompt.ts#selectPromptAlerts`, `#truncatePromptToFloor` are not exported.
- **Effect**: a verifier can only read the `PromptWindow` counters, not recompute the slice; this limits independent validity checking.
- **Exact fix**: export them on an ops-facing barrel (or expose a pure `previewPromptSlice` helper) so validity can recompute.
- **Negative regression**: given the same observation, an independent recomputation must match the published window counts.
- **Positive regression**: default run's prompt fingerprint is unchanged.
