# Fatigue gate

## Scope

Does an over-fatigued operator fail the binding gate rather than bind anyway?

## Contract

- The exhaustion cutoff is **90**: `operatorQualifiedForOperation` refuses an owner with `wellbeing.fatigue >= 90` and a hired hand that fails `workerAvailable` (`src/farmbench/engine/scheduler/index.ts:283`, `src/farmbench/engine/labor.ts:518`).
- The active loop re-checks the bound operator every tick and pauses an order with `operator_exhausted` (`src/farmbench/engine/scheduler/index.ts:868-892`).
- `activateOperationWorkOrder` returns `OPERATOR_EXHAUSTED` for both an owner and a hired hand (`src/farmbench/tools/registry-work-order-activation.ts:340-393`).
- The 1.5x daily shift cap is `workerWithinDailyShiftCap` (`src/farmbench/engine/labor.ts:575`), called from the same qualification predicate (`src/farmbench/engine/scheduler/index.ts:308`).
- `fatigueGainForHours` applies a 5-point gain per hour above 8 (`src/farmbench/engine/labor.ts:170`), and the nightly recovery is 12 points (`NIGHT_FATIGUE_RECOVERY_POINTS`).
- `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` says a hired hand must "stay inside the 1.5x daily shift cap"; `lat.md/environmental-systems.md#Worker safety` ties the hazard rate to `fatigue/100`.

## Runtime evidence (seed 1)

Probes: `probes/probe-gates.seed1.ts|out`, `probes/probe-limits.seed1.ts|out`, `probes/probe-year.seed1.ts|out`.

- Fatigued hired hand (`fatigue: 90`): `operatorQualifiedForOperation` returned `false`; `activate_work_order` returned `OPERATOR_EXHAUSTED` (`enablingTool: "rest_worker"`), order stayed `proposed`; a queued order did not bind the fatigued hand (the qualified owner was bound instead).
- Fatigued owner (`fatigue: 90`): `activate_work_order` returned `OPERATOR_EXHAUSTED` with `wellbeing: 64`; the dispatch tick left the order `queued` when no other qualified hand existed.
- Active order + bound hand at `fatigue: 90`: the next scheduler tick paused the order with `status: "paused_operator"`, `pausedReason: "operator_exhausted"` and `progressPct: 0`.
- In the 1,460-tick year probe, no progress event (`0`) occurred with a pre-tick operator fatigue >= 90. After the owner was set to 90 at day 4, no further progress occurred.

## What is broken or missing for an AI agent

**Daily shift cap leak (Finding F2).** `operatorQualifiedForOperation` passes `order?.lastProgressHours ?? 0` to `workerWithinDailyShiftCap` (`src/farmbench/engine/scheduler/index.ts:308-311`). A freshly queued order has no `lastProgressHours`, so the requested-hours argument is `0`; the cap comparison is `hoursUsedToday + 0 <= shiftHours * 1.5`. `availableOperatorIds` only enforces the worker's daily-room check when `clock.phase === 'night'` (`src/farmbench/engine/scheduler/index.ts:2006`, `2023-2028`), and `operatorQualifiedForOperation` has no owner-hours check at all.

Observed in `probes/probe-limits.seed1.out`:

- Worker seam `hoursWorkedToday = 12` (the 8 h x 1.5 cap): `workerWithinDailyShiftCap(..., 0)` true, `operatorQualifiedForOperation(...)` true; tick 1 bound the queued order, tick 2 progressed 72% with `lastProgressHours = 5.497`, for `totalDayHoursAfter = 17.497`.
- Owner `wellbeing.workedHoursToday = 12` (the 12 h cap): tick 1 bound `W-owner`, tick 2 progressed 72% with `lastProgressHours = 5.497`, for `totalDayHoursAfter = 17.497`.

## Verdict

**Fatigue cutoff works; the daily shift cap is bypassed by auto-dispatch.** The 90-point fatigue gate and its active re-check are live and correct. The 1.5x daily cap is not enforced for a freshly queued order in daytime or for the owner outside night.


---

**Implementation status (post-fix):** the gaps recorded in this stage are fixed and verified; see [findings-and-fixes.md](findings-and-fixes.md#implementation-status) and [verification.md](verification.md#implementation-verification-post-fix).
