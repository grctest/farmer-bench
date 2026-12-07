# Stage 3 - Persistence

Does climate state advance across years with wet/dry persistence and whiplash
suppression?

## What works

- `advanceClimateState` keeps an active regime until its `endsYearIndex/endsDay`
  pass, then rolls a new one into a bounded 12-entry history
  (`src/farmbench/engine/weather.ts:1193-1251`).
- Duration comes from the catalog shape (`min_years`..`max_years`) via a seeded
  draw (`weather.ts:1155-1167`), so regimes persist 1-5 years depending on
  kind.
- Whiplash is rejected twice: inside `climateRegimeSequence`
  (`calibrated-weather.ts:112-128`) and again against the last two history
  labels in `advanceClimateState` (`weather.ts:1226-1241`).
- `createClimateSystem` is the single catalog-aware authority and runs before
  the scheduler (`weather.ts:1253-1306`).

## What is broken or missing

- The two suppression passes operate on different inputs: the sequence pass
  uses a fresh per-year draw indexed by `clock.yearIndex`, while the history
  pass uses actually persisted regimes. A regime that persisted several years
  makes the sequence index skip years, so the two passes can disagree and a
  drawn regime can be coerced to `neutral` even though its wet/dry label is
  not a whiplash against history.
- Whiplash is judged only on the wet/dry projection. `heat` maps to `dry` and
  `cool` to `wet` (`weather.ts:1016-1030`), so a `heat` year followed by a
  `cool` year (a large temperature swing) is never suppressed.
- `weatherYearFor` (`weather.ts:1640-1659`) has no production caller (grep
  finds only its definition), so the multi-year full-year weather read is dead
  code.

## Fix

- Make one suppression authority: either persist the sequence and index by
  absolute run year, or drop the sequence pass and suppress only against
  history.
- Include temperature-based kinds in the whiplash test (for example treat
  heat->cool as a whiplash pair).
- Wire `weatherYearFor` into the multi-year outlook or remove it.
