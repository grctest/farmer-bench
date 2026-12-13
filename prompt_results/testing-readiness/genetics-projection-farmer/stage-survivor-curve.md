# Stage: `survivorsAfterDays` and `cohortSurvivorProjection`

Design intent: `lat.md/livestock.md#Herds` states that
`src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays` projects surviving head from the
calibrated baseline and is advisory only - not the settlement authority inside `settleMortality`.

## Source evidence (source-verified)

- `calibrated-livestock.ts#survivorsAfterDays(species, head, days)` validates non-negative head
  and days, reads `SPECIES_LIFECYCLE_BASELINES[species].dailyMortalityRate`, and returns
  `max(0, head * (1 - rate) ** days)`. It is a real function in this module, not a re-export
  alias, but it is a pure calculator.
- `#cohortSurvivorProjection` wraps it with `advisoryOnly: true` and projected losses.
- Caller search: `survivorsAfterDays` appears only in tests
  (`tests/helper-wiring.test.ts`, `tests/unit/engine/calibrated-livestock.test.ts`,
  `tests/unit/final-bio-animals.test.ts`). `cohortSurvivorProjection` is re-exported from
  `src/farmbench/engine/livestock.ts` (a barrel alias) and has no caller in `src/`.
- The live mortality authority is `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`
  invoked by `advanceHerdForTick`, which removes integer head and writes off value through the
  shared livestock value helpers.

## Observed state changes

None from the projection. A caller who wants the number to mean something must still run a tick.

## Rejection codes

`RangeError` for negative head or days. No tool exposes the helper.

## Verdict

- Advisory curve cannot overwrite the calibrated growth or survivor authority: **PASS**
  (runtime **not re-probed**).
- Documented as advisory with no live caller: matches intent.
