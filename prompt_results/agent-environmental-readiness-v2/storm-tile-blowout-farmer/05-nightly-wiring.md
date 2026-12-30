# Nightly wiring

## Scope

Is blowout evaluated each night in the agronomy loop, not just on demand?

## Evidence

- `source-verified`
- `runtime-probed` (seed 5: driven through the real Agronomy tick on each storm night)

## Source chain (reachable from the season loop)

1. `src/farmbench/engine/systems.ts:255` — `createStandardSystems` calls
   `createAgronomySystem(10, {...})`; the agronomy system is in the standard system set
   (`standardSystemNames` includes `'agronomy'`, `systems.ts:209-220`).
2. `src/farmbench/engine/agronomy.ts#createAgronomySystem` runs once per tick and calls
   `settleFieldWeatherAndSoil` per field (`agronomy.ts:1395`).
3. `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` (line 112):
   the blowout block runs only when `context.completedClock.phase === 'night'`
   (line 165), so it is a nightly roll, not a per-read recompute.
4. When it fires: `applyTileBlowout` → `stampTileBlowoutSeason` → persist
   `tileBlowoutDetail` → emit `TILE_BLOWOUT` notice.
5. Next-night guard: `tileBlowoutCooldownActive(drainage, yearIndex)` skips the roll when
   `lastBlowoutYearIndex === yearIndex`, and `repairTileBlowout` deliberately does not
   clear that key.
6. The Night scheduler also runs `runNightAutomations` →
   `advanceDrainageNight` (`src/farmbench/engine/automation.ts:334`), which applies annual
   maintenance, condition decay/upkeep and writes `trafficabilityGain`.

## Runtime proof (seed 5)

The probe set the clock to each of seed 5's 10 qualifying storm nights and ran the real
`createAgronomySystem` tick (`runTick(state, [agronomy], { seed }, undefined, { validate: false })`).
- On days 56, 65, 72, 113, 119, 137, 153, 156, 165: no blowout (probability 0.093–0.140,
  rolls missed).
- On day 211: **blowout** fired from the nightly tick, with the `TILE_BLOWOUT` notice and
  the `drainage:blowout:F-001` observation alert.
- After `repair_tile`, the same-season cooldown key `lastBlowoutYearIndex` remained `0`,
  so no later night can re-roll.

## What is broken or missing

- **The documented `repair_tile` work order is not created here** (see
  [03-blowout.md](03-blowout.md)); only the notice is emitted. `lat.md/weather.md:39`
  still describes the queue.
- **The once-per-season cooldown is a hard cap**: even if the agent does not repair, the
  field cannot blow out again that season (and after repair it is also capped). Combined
  with the storm gate this makes the annual event count 0 or 1.
- **Condition decay in the Night automation is cancelled**: `advanceDrainageNight`
  (`automation.ts:390-410`) decays by `TILE_CONDITION_DECAY_PER_YEAR` on day 1 and then
  adds the same constant back as "upkeep" (`upkeep = min(1, condition + TILE_CONDITION_DECAY_PER_YEAR)`),
  so `tileCondition` stays at 1 until a blowout. Only the blowout probability's age term
  still ages, not condition. A year-end regression test should pin the intended wear.
- **The full standard 365-day loop is heavy** (see the probe note): a single
  `advance_one_day` through the standard system set costs ~6.7 s per day under load
  (≈40 min per year), and an Agronomy-only tick ~5 s; a full-year `--seed 1` dispatcher
  probe was interrupted for that reason. This is a runner-cost observation, not a logic
  bug, but it affects how many seeds an audit can practically probe.

## How to fix

- Queue the `repair_tile` work order in the nightly blowout block (or drop the claim).
- Decide whether condition should actually decay: remove the day-1 `upkeep` add-back on
  the condition seam (keep the cash charge), or lower it to a partial offset.
- For auditability, add a `FARMBENCH_DISABLE_SPATIAL_GRID`-style fast path or document a
  reduced-system probe recipe (Agronomy-only ticks) in `lat.md/tests`.
