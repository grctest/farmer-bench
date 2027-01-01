# Stage 01 — Tier configs

## Promise

`DIFFICULTY_TIER_CONFIGS` sets capital 1×/0.65×/0.4×, forecast skill 65/45/25, observability tiers and shock/parcel multipliers as documented.

## Observed

Probe (`bun /tmp/fbprobes/difficulty.ts`):

```
standard: capital 1, shock 1, forecast 65, obs full, parcel 1
hard:     capital 0.65, shock 1.5, forecast 45, obs noisy, parcel 0.9
stress:   capital 0.4, shock 2.5, forecast 25, obs delayed, parcel 0.8
```

`difficultyTierConfig('nope')` throws `RangeError: unknown difficulty tier: nope`. The multipliers are derived from `FALLBACK_STARTING_CAPITAL`, `FALLBACK_SHOCK_MULTIPLIER` and `FALLBACK_PARCEL_QUALITY` (`src/farmbench/engine/run-config.ts`).

`difficultyEvidence('hard')` returned `{startingCapitalMultiplier:0.65, shockFrequencyMultiplier:1.5, observability:'noisy', forecastSkillPct:45}`.

## Verdict

**Works.** Values match `lat.md/runner-scripts.md#Difficulty, conduct, and stewardship`.

## Fix

None.
