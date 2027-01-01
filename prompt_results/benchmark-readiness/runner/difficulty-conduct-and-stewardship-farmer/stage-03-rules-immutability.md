# Stage 03 — Rules immutability

## Promise

`difficultyRunConfig` stamps a `standard` ruleset and never changes rules or scoring.

## Observed

`src/farmbench/runner/difficulty.ts#difficultyRunConfig` returns:

- `rulesetId: 'realism_v1'` for every tier (no rules change),
- `difficulty: tier`,
- `observability: config.observability`,
- `profileIds: ['difficulty:<tier>', 'observability:<obs>']`,
- `forecastSkillPct` and optionally the bounded `shockFrequencyMultiplier`.

No scoring weights, rule ids or tool semantics appear in the run-config object. Probe printed `ruleset realism_v1` for standard, hard and stress.

## Verdict

**Works.** Difficulty only labels/scales opening conditions; it does not alter rules or scoring.

## Fix

None.
