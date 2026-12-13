# Stage 4 - Brooders

Goal: `assessBrooder` and the brooder action actually reduce losses when the agent applies protection.

## What works

- `livestock-ration.ts#assessBrooder(tempC, ageDays)` publishes a target
  `max(24, 33 - floor(age/7) * 3)` C, a cold code below `target - 3` (2% mortality, 3 health penalty), a hot code above `target + 4` (0.8% mortality, 2 health), and `BROODER_OK` in between.
- The Night tick consumes it when `brooderTempC` is set and `daysSinceBirth <= 21` for layer/broiler: health penalty, head loss `ceil(cohort * mortalityRate)`, and a notice.
- `manage_livestock action=microclimate brooderTempC=...` is a paid, persisted mutation (3,000 cents when changed) with a bounded range 20..45 C; the value survives into the next tick.
- The chore `check_brooder` is a registered species chore with a 900-cent cost and 7-day interval.

## What is broken or missing

- **The chore sets a cold brooder.** `species-husbandry.ts#performSpeciesChore`
  (`check_brooder`) writes `max(20, 33 - min(10, daysSinceBirth))`; the assessment target is
  `max(24, 33 - floor(age/7) * 3)` with a cold threshold of target - 3. At ages 4, 7, 14,
  20 and 21 the written value is below the threshold (for example age 7: 26 vs threshold 27;
  age 14: 23 vs 24; age 21: 20 vs 21), so the advertised husbandry action causes brooder
  mortality and health loss for most of the brooding period. See CN-01.
- **Head fallback can be the whole herd.** The tick calls
  `newbornHeadFor(herd, herd.head)`; with no tracked cohort the fallback is all head, so a cold brooder can kill 2% of adult layers rather than 2% of chicks. See CN-06.
- Brooder temperature is not exposed in `get_herd_status` (CN-09), and the hot band has no separate user-facing warning.
- The chore's health delta (+1) is applied by the chore path, but the brooder assessment's -3 lands on the next Night; the net advertised benefit is negative on a cold brooder.

## Evidence

`src/farmbench/engine/livestock-ration.ts#assessBrooder` (662-690),
`src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (328-338),
`src/farmbench/engine/livestock-husbandry.ts` (452-468),
`src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (1185-1290).
