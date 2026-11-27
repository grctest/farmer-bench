# Stage 3 — Persistence

**Question:** does climate state advance across years with wet/dry persistence and whiplash suppression?

## Source-verified mechanics

- `advanceClimateState(climate, clock, seed, catalog?)` (`src/farmbench/engine/weather.ts:1011-1055`) keeps the active regime while `endsYearIndex/endsDay` has not passed; on expiry it appends the old record to a history capped at 12 (`slice(-12)`), rolls a new candidate, and applies suppression.
- Suppression uses the last two history labels mapped through `climateToWeatherRegime` (`drought→dry`, `wet→wet`, everything else `normal`) plus the candidate: `isWhiplashSequence([...recentLabels, candidateLabel])` (`weather.ts:1030-1045`). A whiplash candidate is replaced by a neutral record with multiplier 1, delta 0, shift 0.
- `isWhiplashSequence` and `coherentRegimeSequence` are real (`src/farmbench/engine/calibrated-weather.ts:95-128`): they detect `dry→wet→dry` and `wet→dry→wet` triples and insert `normal` to break them.
- `WET_DRY_MARKOV` supplies seasonal wet-after-wet/wet-after-daily probabilities used by the daily generator (`calibrated-weather.ts:139-177`), giving wet-day persistence within a season.
- `createClimateSystem` runs before the scheduler and uses the post-tick clock (`weather.ts:1057-1066`), so an expiring regime cannot leak into the scheduler on the boundary tick.

## Gaps / broken

- **Dead helper:** `climateRegimeSequence` (`weather.ts:880-900`) has **no caller** anywhere in `src/farmbench` (grep finds only its definition). Its whiplash logic is duplicated inline in `advanceClimateState`; the named, testable sequence API is not the live authority.
- **Suppression excludes heat/cool:** `climateToWeatherRegime` collapses heat and cool to `normal` (`weather.ts:864-870`), so a `drought→heat→wet` or `heat→cool→heat` sequence is never flagged as whiplash even though the baseline swings materially (`temperature_delta_c` +2.5 vs -2).

**Verdict:** live persistence and narrow whiplash suppression work; sequence helper is dead code and heat/cool swings are invisible to suppression. **Runtime-probed: none.**
