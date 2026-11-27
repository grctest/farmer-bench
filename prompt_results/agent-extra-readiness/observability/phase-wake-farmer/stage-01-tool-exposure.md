# Stage 1 — Tool exposure

**Claim under test:** is the sleep tool registered, dispatcher-routed, and callable from a fixed-seed run?

**Source-verified.** Multi-day sleep is an argument form of `end_phase`, declared in `src/farmbench/tools/registry/clock.ts` (tool description at line 20: `wake_in_days=1-30`, `interrupt=critical|none`). The tool's handler computes `wouldWakeNow` and `wakeTriggers` at lines 65–98. `end_phase`/`end_day` entries are part of `TOOL_REGISTRY` through the registry barrel, and dispatcher admission goes through `src/farmbench/runner/dispatcher.ts#invokeTool`/`#invokeToolCore`. `src/farmbench/runner/phase-controller.ts#parseSleepRequest` (lines 53–70) is the shared parser: safe integer in `(1,30]`, `interrupt` defaults to `critical`. `src/farmbench/runner/phase-advance.ts#advanceSleepDays` bounds cascades (`lat.md/simulation.md#Sleep and multi-day advance`).

**Runtime-probed.** No dispatcher sleep invocation was executed (bun unavailable). The wake helpers were probed directly; tool registration is **source-verified only**.

**Verdict:** PASS on registration/routing (source-verified); fixed-seed sleep round NOT PROBED.
