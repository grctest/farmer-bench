# Stage 3 - Stand kill

Lens: does a frost event kill tender stands through a real factor that mutates
the stand, not just a notice? Evidence is **source-verified**; no runtime probe.

## What works

- `src/farmbench/engine/timing-curves.ts#frostKillFactor` (lines 251-266)
  grades the gap below hardiness with a 2.2 C tender slope and a 12 C hardened
  slope for winter wheat. `crop-kill-gates.ts#evaluateCropKillGates` (lines
  140-269) resolves `killCause: 'frost'` when the factor is zero and no guard
  applies (line 204), and the agronomy tick writes `stage: 'failed'`,
  `dailyQuality: 0`, `deathCause: 'frost'` and `cumulativeQuality <= 0.02`
  (`agronomy.ts` lines 1922-1935). This is a real mutation, not a notice.
- The same verdict is shared by whole-field and zoned stands
  (`crop-zones.ts#advanceZoneTick` lines 726-773), and `gradedFrostFactor`
  feeds `thermalQuality` (`agronomy.ts` lines 2020-2032).
- The structural buffer is added at kill time:
  `protectedBufferC = frostBufferC(field) + (guardedLastNight ? 3 : 0)`
  (`agronomy.ts` lines 1874-1877; `FROST_GUARD_BUFFER_C = 3` in
  `water-operations.ts` line 63), and `frostBufferC` is capped by structure kind
  (4 C greenhouse down to 1 C cold frame, `protected-cultivation.ts` lines
  84-97).
- A guard prevents the kill: `frostSurvivalFactor` from the arm suppresses the
  frost death (`crop-kill-gates.ts` lines 189-206).
- `frostKillMinC` comes from field weather with the clamped frost floor
  `[-5.5, -0.5] C` applied while a frost event is active
  (`agronomy-field-weather.ts` lines 142-146), so a frost pocket really bites.

## Gaps for an agent

- **The guard is read one night late.** `advanceWaterOpsNight` stamps
  `frostGuardOrdinal: now` at Night D (`water-operations.ts` line 535), while
  agronomy compares it with `day - 1` (`agronomy.ts` lines 1864-1868 and
  2109-2113). No day-D check can see an arm bought for night D; the guard lands
  on day D+1 with a survival factor priced from day D's temperature. (High -
  H1)
- **The survival factor still taxes quality.** Even when the guard prevents
  the kill, the same 0.7/0.85 factor multiplies `thermalQuality` together with
  the raw `gradedFrostFactor` (`agronomy.ts` lines 2020-2032), so a guarded
  night can zero the day's quality or shave it on a mild night with no frost.
  (Medium - M1)
- **Corn, soybean and sorghum have no published hardiness entry**, so the kill
  gate uses the 0 C default while the other gates treat them as never tender -
  the kill and the decision surfaces disagree about the same crop. (High - N1)

## Verdict

**Real and functional as a kill path**, but the paid guard does not protect the
night it is bought for and still costs quality when it works.
