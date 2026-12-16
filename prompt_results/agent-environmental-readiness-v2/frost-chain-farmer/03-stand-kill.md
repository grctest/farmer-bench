# Stage 3 - Stand kill

## What works (source-verified)

- `src/farmbench/engine/timing-curves.ts#frostKillFactor` grades kill by the gap below hardiness; `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`
  resolves `killCause = 'frost'` when the kill factor is zero and no guard
  applies, and the agronomy tick sets the stand `failed` with
  `deathCause: 'frost'`, `dailyQuality: 0` and cumulative quality capped
  (agronomy lines 1922-1935). That is a real state mutation, not a notice.
- The guard buffer is added at kill time (`protectedBufferC = frostBufferC(field) + (guardedLastNight ? FROST_GUARD_BUFFER_C : 0)`),
  and `frostGuardSurvivalFactor` can rescue a stand the guard covered.
- `frostKillMinC` comes from the field weather with the microclimate frost
  pocket applied (`frostPocketOffsetForProfile`, clamped to -5.5..-0.5 C).

## Gaps for an agent

- **One-night guard offset.** `agronomy.ts` line 1865 treats a guard as active
  only when `frostGuardOrdinal === yearIndex * 365 + day - 1`, i.e. the previous
  night, while `advanceWaterOpsNight` stamps arms with the day it resolves
  (`water-operations.ts` line 502, `now`). A guard armed for tonight is not
  seen by tonight's kill check (High; the prompt's caveat).
- **The survival factor is an unconditional quality penalty.** The guarded
  stand's frost quality loss is applied through the graded frost factor even
  when the guard fully prevented kill, so protecting still costs quality
  (Medium; the prompt's caveat).

## Fix

Stamp the arm with the ordinal the agronomy reader expects (or have agronomy
read the same `frostGuardActiveOn(ordinal, year, day)` predicate the water ops
uses), and price guarded frost as reduced kill only, not as an extra quality
haircut.
