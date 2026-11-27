# Stage 5 — Cross the boundary

**Design claim.** A bounded multi-day sleep can move the farm to and past day 365 without a stuck clock or a reset of keyed state.

**Source-verified chain.** `lat.md/runner-internals.md#Phase control and reflection`: `runner/phase-controller.ts#parseSleepRequest` accepts only a safe integer `wake_in_days` in `(1, 30]`; `runner/phase-advance.ts#advanceSleepDays` rejects when a cascade exceeds `wakeInDays * MAX_END_DAY_TRANSITIONS` with `MAX_END_DAY_TRANSITIONS = 5` (`runner/phase-controller.ts`, doc `:21`). `dispatcher.ts` uses `absoluteRunDay` for attempt stop checks (`:763,1254,1276`); `attempt.ts` uses it for horizons (`:163,457,532,575`). The engine clock carries `yearIndex`, `day`, `phase`, `ticks`; `core/calendar.ts#absoluteRunDay` (`:94-102`) maps `(yearIndex, day)` to a monotonic day, so day 365 → day 1 increments `yearIndex`.

**What works.** The sleep is bounded to 30 days per request and five transitions per requested day, so a multi-day sleep cannot loop forever. All carryover helpers consulted in Stages 2-4 receive `clock.yearIndex`, so aging continues through the wrap. `lat.md/core-primitives.md#Calendar` confirms the 365-day, 1460-tick horizon is frozen and `absoluteRunDay` is the single cross-year coordinate.

**What is broken/missing.** No runtime probe was executed (bun unavailable), so the observed behavior of a specific `--seed 1` sleep across the boundary is *not* verified here. The code path is source-verified only. Also, `pausedYearIndex`/`dueYearIndex` are nullable; an older state that lacks them returns 0 from `pausedDays` (`carry-over.ts:268`) and thus would not age at all across the boundary until re-anchored by the Night pass.

**Fix.** Add a fixed-seed regression test that sleeps from day 360 to day 5 with a paused order and asserts `pausedDays === 10`, `machineId === null`, and `overdueBumps <= 7`; backfill `pausedYearIndex`/`dueYearIndex` on legacy state load.

**Evidence class:** source-verified. No runtime probe run.
