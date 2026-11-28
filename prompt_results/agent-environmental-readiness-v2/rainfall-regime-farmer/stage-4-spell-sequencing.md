# Stage 4 — Spell sequencing

Wet and dry runs must be coherent, without day-to-day whiplash, and the Markov structure must hold in play.

**Design intent:** `lat.md/weather.md#Daily weather` documents seasonal `wetAfterWet`/`wetAfterDry` pairs and whiplash suppression via `coherentRegimeSequence`; `lat.md/design-decisions.md#Determinism first` requires seed-stable chains.

**What works (source-verified):** `dailyWetStatesForSeed` (`weather.ts:228-260`) builds a memoized two-state chain using `wetProbability` (`calibrated-weather.ts:152-161`) with seasonal transition tables (`:139-149`) and streak counters (`:242-248`). `coherentRegimeSequence` and `isWhiplashSequence` (`calibrated-weather.ts:95-127`) reject multi-year drought-flood-drought flips, and regime selection is catalog-backed (`weather.ts:37-41`).

**What is broken (source-verified, High-Medium):** the chain is seeded on `(seed, season)` only — `dailyWetStatesForSeed(seed)` has no regime argument, and `pWet = wetProbability(season, previousDayWet)` (`weather.ts:236`). Regime multipliers are applied *after* the chain in `applyClimateRegimeState` (`weather.ts:1534-1564`) and `applyClimateRegime`, scaling `precipMm` but leaving `isWetDay`, `wetStreakDays` and `dryStreakDays` unchanged. A wet/dry regime therefore cannot shift realized wet-day frequency or spell length; only rain amounts change. This is the still-open F-1.

**Fix:** derive `pWet` from `wetProbability(season, previousDayWet, regime)` and key the wet-state cache on `(seed, regime)`; add a metamorphic test that a wet regime raises realized wet-day fraction toward `wetDayStationaryProbability` (`calibrated-weather.ts:168`).

**Verdict:** spells are coherent and reproducible but regime-independent.
