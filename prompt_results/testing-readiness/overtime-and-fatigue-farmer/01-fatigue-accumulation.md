# Fatigue accumulation

## Scope

`fatigueGainForHours` and `NIGHT_FATIGUE_RECOVERY_POINTS` must gate availability at the documented threshold (`90` in `workerAvailable`).

## Design anchors (read first)

- `lat.md/machinery-labor.md#Labor` — "`fatigueGainForHours` is `5*(hours-8)` capped at `100`", "`NIGHT_FATIGUE_RECOVERY_POINTS` (`12`) is the nightly recovery applied to every surviving employed hand, with night-work exposure charged as a separate debit, keeping hands from locking themselves out at the `90`-point fatigue cutoff in `workerAvailable`."
- `lat.md/community-welfare.md#Owner work capacity` — hired workers follow a whole-day fatigue cycle through `dailyLaborCycle` and recover at Night through `NIGHT_FATIGUE_RECOVERY_POINTS`.
- Source: `src/farmbench/engine/labor.ts#fatigueGainForHours` (line 170), `#NIGHT_FATIGUE_RECOVERY_POINTS` (line 371), `#workerAvailable` (line 518), `#updateWorkerDay` (line 178); `src/farmbench/engine/labor-system.ts#dailyLaborCycle` (line 165), `nightFatigueAfterRecovery` (line 105, private), `#createLaborSystem` (line 601); `src/farmbench/tools/registry/labor.ts#laborToolEntries` `assign_task` (line 1132, explicit `worker.fatigue >= 90` refusal at line 1187).

## Source verification

- `fatigueGainForHours` returns `Math.min(100, 5 * Math.max(0, hours - 8))` and throws `RangeError` for negative/non-finite hours.
- `workerAvailable` requires `worker.fatigue < 90` and `hours <= worker.shiftHours * 1.5` (so 12 h is the ceiling for an 8 h shift).
- `updateWorkerDay` clamps fatigue at 100; `dailyLaborCycle` applies the same gain at Night; `nightFatigueAfterRecovery` adds `5 * nightWorkExposure` and subtracts `12`, clamping to `[0, 100]`.

## Runtime probe (seed `1`)

`bun /tmp/probe_overtime.ts` — pure values:

```text
fatigueGainForHours(8)=0   (9)=5   (10)=10   (12)=20   (13)=25   (16)=40   (30)=100
workerAvailable(hours 12)=true   workerAvailable(hours 12.1)=false
workerAvailable(fatigue 89, 2h)=true   workerAvailable(fatigue 90, 2h)=false
```

Consecutive 12 h/day `water_round` chores on one hand (8 h shift, wage 2,000c, no-show 0):

```text
day 1  before 0   assign 6   night 0   (late arrival: 12h x 0.75 = 9h; +1 late fatigue)
day 2  before 0   assign 20  night 8
day 5  before 24  assign 44  night 32
day 10 before 64  assign 84  night 72
day 12 before 80  assign 100 night 88
day 15 before 88  assign 94  night 82   (intermittent late arrival)
day 30 before 88  assign 100 night 88
final fatigue 88; workerAvailable(worker, 12) = true
```

Once fatigue reaches 88, the 12 h chore adds 20, the `Math.min(100, ...)` clamp leaves 100, and Night recovery of 12 returns to 88. The hand is never unavailable.

Night recovery from a known fatigue value:

```text
fatigue 80 -> one Night -> 68   (80 - NIGHT_FATIGUE_RECOVERY_POINTS)
```

Night-work exposure (`night_check`, `stockperson`, 12 h/day) does cross the threshold:

```text
day 8 before 78 assign 98 night 91 available false
day 9 before 91 REFUSED OPERATOR_EXHAUSTED {workerId: "W-NW", fatigue: 91, enablingTool: "rest_worker"}
```

The gate itself works: `assign_task` returns `OPERATOR_EXHAUSTED` with `enablingTool: "rest_worker"`; `get_action_capacity` drops `bindableCrew` from 2 to 1 when the hired hand is at fatigue 90; `operatorQualifiedForOperation(state, "W-EX", "till")` returns `false` at fatigue 90.

## Observed state changes, rejection codes, score effect

| Step | Observed |
|---|---|
| 12 h `assign_task` | `OK`; worker `fatigue += 20` (or `19` when attendance is `late`, which also adds `+1`); `payAccruedCents += 28,000` |
| Night after 12 h | `dailyLaborCycle` keeps gain; `nightFatigueAfterRecovery` subtracts 12; `payAccruedCents` -> 0, `wagesPayableCents += 28,000` |
| Fatigue >= 90 | `assign_task` -> `OPERATOR_EXHAUSTED`; `get_action_capacity.bindableCrew` falls; scheduler qualification false; `workerAvailable` false |
| Score effect | Resting a hand is the only way to leave the 88 plateau; a fatigued hand's `workerSkillFactor` falls from 1.035 at rest to 0.828 at fatigue 90 (`src/farmbench/engine/workforce.ts#workerSkillFactor`, line 1342), so harvest grading loses up to ~20% — but at the 88 plateau it is only ~0.84 x, so an always-available 12 h hand keeps ~84% grading forever |

## Status

- Evidence class: `source-verified` and `runtime-probed` (seed 1)
- Outcome: **gate works at the documented 90 threshold; finding F1 — 12 h/day is a fatigue fixed point at 88 and never locks out, i.e. unlimited productive overtime.**

See [findings-and-fixes.md](findings-and-fixes.md) F1.

