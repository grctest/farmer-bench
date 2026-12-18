# 01 - Fatigue accumulation

## Intent (docs)

`lat.md/machinery-labor.md#Labor`: `fatigueGainForHours` is `5*(hours-8)` capped at 100, so
a short assignment does not tire a hand who never crossed eight hours;
`NIGHT_FATIGUE_RECOVERY_POINTS` (12) is the nightly recovery; `workerAvailable` holds the
90-point cutoff. `lat.md/community-welfare.md#Owner work capacity` repeats the same cutoff.

## Source truth

- `src/farmbench/engine/labor.ts#fatigueGainForHours` (lines 170-175):
  `Math.min(100, 5 * Math.max(0, hours - 8))`, with a RangeError for non-finite/negative.
- `src/farmbench/engine/labor.ts#workerAvailable` (lines 499-510): employed, no injury,
  no illness, no time off, `fatigue < 90`, and `hours <= shiftHours * 1.5`.
- `src/farmbench/engine/labor-system.ts#nightFatigueAfterRecovery` (lines 104-114):
  `clamp(fatigue + nightExposure*5 - 12, 0, 100)` on the Night pass.
- `src/farmbench/engine/labor-system.ts#dailyLaborCycle` (lines 164-196) settles one whole
  operator day at Night: `cappedHours = min(bookedHours, shiftHours * 1.5)`, then adds
  `fatigueGainForHours(cappedHours)` - the day-scoped path.
- `src/farmbench/engine/task-assignments.ts#planChore` (line 1076) adds
  `fatigueGainForHours(effectiveHours)` for the individual chore and the tool applies it
  immediately (`src/farmbench/tools/registry/labor.ts:1391-1396`).

## Assessment

The day-scoped path is correct, and the 90-point gate plus 12-point recovery is real. The
chore path is not day-scoped: fatigue is priced from one assignment's hours, while the
shared cap (`workerWithinDailyShiftCap`) only enforces the 1.5x hour ceiling. Splitting a
12-hour day into two 6-hour chores therefore adds zero fatigue (finding P30-F1).

## Runtime probe

```
fatigue 6h + 6h (two chores): 0
fatigue 12h (one day): 20
fatigue 8h: 0  9h: 5
available at fatigue 89 for 12h: true
available at fatigue 89 for 13h: false
night recovery points: 12
```
