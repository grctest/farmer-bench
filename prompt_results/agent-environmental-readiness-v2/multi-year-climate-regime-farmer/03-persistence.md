# Stage 3 - Persistence

## What works (source-verified)

- `climateRegimeSequence(seed, years, catalog, variableEnabled)` draws each year
  and then runs `coherentRegimeSequence` over the wet/normal/dry labels, so a
  dry-wet-dry or wet-dry-wet triple is suppressed (whiplash suppression is real).
- `advanceClimateState` persists the regime state and advances it on the year
  boundary inside `createClimateSystem`, the single catalog-aware authority.

## Gaps for an agent

- **Whiplash only sees wet/dry.** `weather.ts#climateToWeatherRegime` maps both
  `heat` and `drought` to `dry` and both `cool` and `wet` to `wet`, so a
  heat->cool flip is treated as dry->wet and a heat->drought flip as no change.
  Suppression is blind to the temperature axis (Medium).
- **Suppression rewrites regimes.** When a label is flipped to `normal`, the
  year's regime is replaced by `weatherToClimateRegime('normal') = neutral`; when
  a wet label is inserted, `wet`; when dry, `drought`. So a `heat` year adjacent
  to a whiplash can silently become `drought`, and a `cool` year can become
  `wet` - the regime identity changes, not just its coherence (Medium).
- Multi-year sequences are computed on demand and not persisted as an outlook (Low).

## Fix

Run whiplash suppression on the full regime tuple (with heat/cool as their own
axis) and replace a suppressed year with `neutral` explicitly, keeping the
original label in history rather than remapping heat/cool into wet/dry.
