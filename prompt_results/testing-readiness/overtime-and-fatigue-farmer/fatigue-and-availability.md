# Path: fatigue and availability

Scope: whether fatigue is persisted and gates capacity at the documented
threshold. Docs: `lat.md/machinery-labor.md#Labor`,
`lat.md/community-welfare.md#Owner work capacity`.

## Formula

- `fatigueGainForHours(hours)` = `min(100, 5 * max(0, hours - 8))`
  (`src/farmbench/engine/labor.ts:163-168`): no gain at or below an 8-hour day.
- `NIGHT_FATIGUE_RECOVERY_POINTS` = 12 (`labor.ts:336`, alias `:339`), applied by
  the Night labour loop to every employed hand
  (`src/farmbench/engine/labor-system.ts:951-958` through
  `nightFatigueAfterRecovery`, `:104-113`), with a separate 5-point debit per
  outstanding night chore (`:100-112`).
- `workerAvailable(worker, hours)` requires employed, no injury or illness, no
  approved time off, `fatigue < 90`, and `hours <= shiftHours * 1.5`
  (`labor.ts:465-476`).

## Persistence and gating

Fatigue is a `WorkerState` field advanced by `updateWorkerDay`
(`labor.ts:171-191`) and by `dailyLaborCycle` (`labor-system.ts:172-204`). The
scheduler refuses a worker whose fatigue has reached 90
(`src/farmbench/engine/scheduler/index.ts:321-327`), and op eligibility also
applies the daily seam there. Hired-hand fatigue feeds the work-order slip rate
(`slipForOperator`, `scheduler/index.ts:209-238`), so a tired hand produces
fewer productive hours rather than running at nameplate.

## Assessment

PASS for objective 1 in the gating sense: consecutive long days accumulate
fatigue faster than the 12-point Night recovery, and at 90 the hand is
unavailable until rested. The formula itself is uncapped per assignment beyond
the `min(100, ...)`, and the interaction with the Night cycle is recorded as F1
in `findings-and-fixes.md`.

Runtime behaviour not re-probed.
