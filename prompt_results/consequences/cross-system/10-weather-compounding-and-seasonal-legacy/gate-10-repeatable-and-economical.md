# Gate 10 - Repeatable and economical

**Verdict: PASS (source-derived)**

- Evidence class: source-verified structure; runtime not re-probed.
- Determinism: `src/farmbench/core/rng.ts#uniform` keyed by seed/stream/day/phase/index; `src/farmbench/core/canonical.ts#canonicalHash`.
- Fixed order: `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `#assertSameSystemSet`.
- Weather is a pure function of seed and day (`src/farmbench/engine/weather.ts#dailyWeather`), so replay reproduces it; forecasts are derived views, not separate randomness.
- Guard paths: registered domain codes; provider errors end the day (`src/farmbench/providers/session.ts#runProviderDay`).
- Technical support sound; economics is gate 9.
