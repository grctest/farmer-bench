# Stage 5 — Interrupt modes

**Claim under test:** confirm `critical` wakes for critical alerts while `none` never wakes, and single-phase sleeps are unchanged.

**Source-verified.** `src/farmbench/engine/realism/zone-observation.ts#shouldWakeEarlyForAlerts` line 76 returns `false` immediately for `interrupt === 'none'`; otherwise it checks the same critical-withdrawal predicate (lines 77–82). `src/farmbench/runner/phase-controller.ts#parseSleepRequest` lines 56–69 returns `null` for a missing/≤1/out-of-range `wake_in_days`, so single-phase sleeps never enter the wake path; `interrupt` defaults to `'critical'` unless explicitly `'none'`. `src/farmbench/tools/registry/clock.ts` lines 71–78 sets `wakeAlerts = []` and `wouldWakeNow = false` for single-phase sleeps. `lat.md/simulation.md#Sleep and multi-day advance` documents exactly this.

**Runtime-probed.** In the realism-style state: `shouldWakeEarlyForAlerts(cw, 'critical') === true`, `shouldWakeEarlyForAlerts(cw, 'none') === false`. Single-phase behaviour was source-verified (no sleep tool round executed).

**Verdict:** PASS — both modes probed at helper level; single-phase path source-verified.
