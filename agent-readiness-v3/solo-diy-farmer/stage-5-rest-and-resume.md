# Stage 5 — Rest, night settlement, carry-over and resume

## Intended behavior (lat.md)

`lat.md/simulation.md#Sleep and multi-day advance` says sleep is the only tool path that can cross multiple days and is bounded/clamped; `lat.md/runner-internals.md#Phase control and reflection` documents `parseSleepRequest` and `MAX_END_DAY_TRANSITIONS`. `lat.md/scheduler.md#Carry-over and resume` says paused or overdue orders carry forward with bounded auto-cancel and explicit resume rules, and an operator pause is never auto-resumed. `lat.md/machinery-labor.md#Labor` says all nightly domain passes now run on owner-only farms.

## What works now

- **Clock controls are implemented and now unambiguous.** `end_phase`/`end_day`/`reflect` live in `src/farmbench/tools/registry/clock.ts`; `end_phase` accepts `wake_in_days` 1–30 and `interrupt: 'critical'|'none'`. `parseSleepRequest` validates integers 2–30 (`src/farmbench/runner/phase-controller.ts#parseSleepRequest:53-70`) and `MAX_END_DAY_TRANSITIONS = PHASES.length + 1 = 5` (`:26`) bounds cascades. The shipped seed-1 driver completed all 365 days.
- FIXED since v2 — **`end_day` no longer skips a day (N2).** `src/farmbench/runner/dispatcher.ts:1187-1211` rejects `end_day` outside reflection with `NOT_IN_REFLECTION` and a `skippedDay` preview naming `advance_one_day` (no round charged). A new `advance_one_day` tool (`dispatcher.ts:1213-1261`; registered at `src/farmbench/tools/registry/labor.ts:466-481`) advances exactly one day. Probe: `end_day` on quiet morning returned `NOT_IN_REFLECTION` with `dayAfter=1`; `advance_one_day` moved day 1 → day 2.
- **Multi-day sleep works for injury recovery.** `rest_until_fit` clamps to the recovery nights (`min(30, max(2, recoveryDaysRemaining))`) and calls `advanceSleepDays` (`dispatcher.ts:1263-1294`). Probe woke a 21-night injury on day 22 with `recovering`/`capacityMultiplier: 0.5`.
- FIXED since v2 — **night settlement is complete on solo farms.** `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:535-556`) runs all owner-only domain passes on both the hired and `state.labour === undefined` paths (588-599, 927); `src/farmbench/engine/tick.ts#runTick` runs the canonical system order with finance-night rent/interest/insurance/upkeep postings (`lat.md/finance-night.md`). The owner seam consumes exposure nightly (`labor-system.ts:437`).
- FIXED since v2 — **owner-injury pauses survive recovery.** The night carry-over pass at `src/farmbench/engine/scheduler/index.ts:1006-1036` exempts `paused_operator` orders whose `pausedReason === 'paused_owner_injury'` from the 21-day `stale_paused_order` cancel while the owner is unavailable, and resets their `pausedDay` each night so the clock never ages. When the owner recovers, the reason becomes `'owner recovered'` (1028-1035). This closes v2 S6. `autoResumeDecision` (`src/farmbench/engine/scheduler/carry-over.ts:330`) is now wired into a tool (`src/farmbench/tools/registry/scheduler.ts:898,1029`) instead of being dead code, and remains "operator pause is never auto-resumed" by design.
- FIXED since v2 — **orders stalled by a breakdown surface a recovery path** in the observation (`lat.md/tools.md#Observations`, `src/farmbench/engine/observe.ts` recovery-alert block).

## What is broken or missing now

1. **Multi-day sleep still has no `wake_when: 'owner_fit'` argument (residual of S6).** `parseSleepRequest` accepts only a fixed integer `wake_in_days` ≤ 30 (`phase-controller.ts:53-70`); wake triggers are critical alerts and bankruptcy. `rest_until_fit` supplies the owner-fit behavior as a dedicated tool instead, so this is an ergonomics residual rather than a dead end.
2. **`advance_one_day` advances a full day even if the agent wanted only a phase.** It is explicitly documented as a full-day step (`labor.ts:468-472`) and reports a `skippedDay` notice; an agent must use `end_phase` for single phases. This is by design, not a defect.
3. **Reflection rounds still narrow the tool surface.** During reflection, `get_observation` is filtered out and only memory/reads/`reflect`/`end_day` are available (`dispatcher.ts:482-497`). Rejected read-only calls no longer charge rounds (N1 FIXED), so the exit is safe.

## Exact fixes

- Optional: add `{ wake_when: 'owner_fit' }` to `src/farmbench/runner/phase-controller.ts#parseSleepRequest` and have `rest_until_fit` emit it, so the sleep record states the chosen wake day explicitly (clamped to `OWNER_RECOVERY_DAYS[severity]`).
- Keep `advance_one_day` and the `NOT_IN_REFLECTION` guard; add a unit test that `end_day` outside reflection never advances the clock and that `advance_one_day` advances exactly one day.
- Keep the owner-injury pause exemption; add an integration test: severity-2 injury + owner work order, advance 22 nights via `rest_until_fit`, assert the order is still `paused_operator`/`paused_owner_injury` and resumable after recovery.

Cross-reference: [findings-and-fixes.md](findings-and-fixes.md) (S6, N2, S5), [stage-4](stage-4-daily-life.md).
