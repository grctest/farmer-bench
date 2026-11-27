# Stage 8 — Evidence and settlement

**Claim under test:** does a fixed-seed year produce observable evidence of correct waking?

**Source-verified + runtime-probed.** With `seed:'1'` and a realism-style state, direct helper calls produced: `criticalWakeAlerts` = 3 ids, `criticalAlertIds` = same 3, `shouldWakeEarlyForAlerts(...,'critical') = true`, `(...,'none') = false`, `quietDayHint = null` while warn/critical alerts were present. On the standard opening the wake set was empty and the quiet hint was non-null. This is direct, reproducible evidence that the wake predicate and quiet-day predicate behave as documented.

**Limits.** No 365-day `farmbench run --seed 1` and no `invokeTool` sleep round were executed (bun unavailable). The actual `phase-advance.ts` early-wake branch is source-verified, not runtime-probed. No settlement of an alert after wake was performed.

**Verdict:** predicate PASS; actionability FAIL. Findings F1–F3.
