# Stage 2 — Critical ids

**Claim under test:** trace `criticalAlertIds` to see which alert ids are tagged wake-worthy.

**Source-verified.** `src/farmbench/runner/phase-controller.ts#criticalAlertIds` (lines 73–75) is `criticalWakeAlerts(state).map(a => a.id)`. **Live callers:** `src/farmbench/runner/phase-advance.ts` lines 290 and 332, where the ids populate the sleep outcome `{reason:'critical_alert', alertIds}`. `SleepWakeReason` is declared at phase-controller.ts lines 42–45. `lat.md/runner-internals.md#Phase control and reflection` line 21 confirms this chain.

**Runtime-probed.** In the realism-style `--seed 1` state, `criticalAlertIds(state)` returned exactly `['ZONE_STRESS_ALERT:F-001:Z1','PEN_HEALTH_ALERT:H-001:C1','WITHDRAWAL_ACTIVE:H-001']` — identical to `criticalWakeAlerts`. In the standard canonical opening it was empty (no zones/cohorts/treatments).

**Verdict:** PASS — helper is live and ids are correct. No stale symbol.
