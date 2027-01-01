# Stage 10 — Evidence

## Fixed-seed probe

`bun /tmp/fbprobes/difficulty.ts` created the canonical opening with seed `audit-difficulty` and exercised:

- `DIFFICULTY_TIER_CONFIGS` values and `difficultyTierConfig('nope')` rejection.
- `applyDifficultyToState` for standard/hard/stress: cash 10,000,000 → 6,500,000 → 4,000,000; ledger postings +1 for hard/stress; `rulesetId: realism_v1`.
- `buildStewardshipReport` for each applied state and invalid horizon rejection.
- `deriveConductProfile` purity (canonical hash and JSON unchanged), `delegationQualityPct: 50`, `validateConductProfile`.
- `delegationQuality` empty → 0.5; `DEFAULT_DELEGATION_QUALITY` → 0.5.
- `buildStanceSeparabilityReport` empty throw, two distinct samples separable, duplicate samples not separable.

## What could not be run

- `applyDifficultyToCatalog` was not invoked against the full catalog; it has no live caller and was verified by source inspection.
- Full scripted persona stance separability run was not executed; the deterministic report was exercised directly.

## Outcome

Difficulty scaling, rules immutability, conduct purity, delegation-quality neutral default and stewardship comparison are live and correct. Catalog difficulty wiring and persona falsification wiring remain API-only.
