# Stage 3 — Fatigue gate

Question: does an over-fatigued operator fail the binding gate rather than bind anyway?

## Source-verified rules

- **Owner:** `src/farmbench/engine/scheduler/index.ts:288` refuses a binding when `state.extendedSystems?.wellbeing?.fatigue >= 90`; injury/lifecycle availability is checked at `:278-287`.
- **Hired hand:** `src/farmbench/engine/labor.ts#workerAvailable:269-277` requires `employed`, no injury, `fatigue < 90`, and `hours <= shiftHours * 1.5`. `operatorQualifiedForOperation` calls it at `scheduler/index.ts:314` with `order?.lastProgressHours`, and adds a whole-day cap through `workerWithinDailyShiftCap` at `:318-322`.
- **Booked-hours source:** `src/farmbench/engine/labor-system.ts#dailyLaborCycle` caps booked hours at the shift multiple and applies the 8-hour fatigue threshold once per day (`lat.md/community-welfare.md#Owner work capacity`); `labor.ts#fatigueGainForHours` and `#NIGHT_FATIGUE_RECOVERY_POINTS` set the gain/recovery bands.
- **Runtime re-validation:** fatigue revokes an existing binding at `scheduler/index.ts:791` and `:1820` (night recovery path re-qualifies before resuming).

## Runtime probe [runtime-probed]

`bun /tmp/opencode/fb020-probes/state2.ts`: a hired hand with `machine_operator` specialty, skill 0.9, employed and rested binds `till` → `true`; identical hand at `fatigue: 90` → `false`; at `fatigue: 95` → `false`. `bun /tmp/opencode/fb020-probes/pure.ts` confirmed the four-phase, 1460-tick season arithmetic that bounds how often the daily fatigue pass runs.

## What works / what is missing

The threshold is enforced at binding, at re-dispatch, and at resume. The 90-point cutoff is the same for owner and hired hand, though the owner's source field (`extendedSystems.wellbeing.fatigue`) and the hired hand's (`labour.workers[].fatigue`) are different seams — an agent must read two places to judge a crew. The 365-day probe did **not** overwork one operator to build fatigue through tools; only the gate threshold was probed, so the end-to-end "overwork → fatigue → failed binding" chain is **source-verified**, not runtime-probed in this audit.

## Fix

Expose each worker's `fatigue`, `shiftHours`, `bookedHoursToday` and `fatigueCutoff` in a readiness view beside `operatorQualified` (F1). Add a seeded integration test that books >8 h on one hand for several days and asserts the next binding is refused with a named reason.
