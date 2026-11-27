# Stage 4 — Wake decision

**Claim under test:** confirm `shouldWakeEarlyForAlerts` is consulted by the live sleep path, not just published.

**Source-verified.** `src/farmbench/engine/realism/zone-observation.ts#shouldWakeEarlyForAlerts` (lines 72–83) has **two live call chains**:
1. Preview: `src/farmbench/tools/registry/clock.ts` lines 71–78 — `criticalWakeAlerts(state)` then `shouldWakeEarlyForAlerts(wakeAlerts, interrupt)`, published as `sleep.wouldWakeNow` and `sleep.wakeTriggers` (lines 88–97).
2. Actual wake: `src/farmbench/runner/phase-advance.ts` lines 282 and 324 — `shouldWakeEarlyForAlerts(criticalWakeAlerts(run.state), 'critical')` gates the early-wake branch, with `criticalAlertIds` recorded in the wake reason (lines 290, 332).

`phase-controller.ts#criticalAlertIds` is re-exported through `observe-alerts.ts` lines 2370–2374 for older importers. The helper is therefore **not** an unwired publication.

**Runtime-probed.** Direct call in the realism-style state: `shouldWakeEarlyForAlerts(criticalWakeAlerts(state), 'critical') === true`. No `invokeTool` sleep round was executed, so the actual `phase-advance` branch was verified by source, not by probe.

**Verdict:** PASS — live caller chain verified.
