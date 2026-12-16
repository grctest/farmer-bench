# Stage 4 — Rock ingestion

**Question:** trace `rockIngestionOutcome`; does hitting rock without a trap cause
real damage and repair cost?

## What the source shows

- `src/farmbench/engine/harvest.ts#rockIngestionOutcome({ trapEngaged, rockPresent })`
  returns `{ damageCostCents: 0, downtimeDays: 0 }` when no rock or the trap is
  engaged, else `{ damageCostCents: ROCK_INGESTION_DAMAGE_CENTS (25,000),
  downtimeDays: ROCK_INGESTION_DOWNTIME_DAYS (2) }`.
- `crop-completion-harvest.ts#applyHarvestCompletion` calls it with the order's
  `rockTrapEngaged`/machine trap state and `rockPresent = stoneLoad > 0`, and
  `#postHarvestLedger` then:
  - rolls `uniform(seed, 'stones.damage', day, (year, 'harvest', 'field', id))`
    against `stoneDamageProbability(stoneLoad)` (0.1 per load, cap 0.3);
  - on a hit posts `repairs` debit / `cash` credit of
    `8_500 * max(1, stoneLoad)` and lowers machine condition by
    `min(6, max(1, 2 * stoneLoad))` through `withRecomputedResale`.

## Verdict

**Works with a magnitude mismatch (F1, Medium).** Real cash and condition effects occur, but the charge is not the published `damageCostCents`: 8,500 for load 1, up to 25,500 for load 3, versus the constant 25,000. And the seeded roll can skip the bill entirely even when the outcome reports damage.

## Fix

Derive the repair from `rockOutcome.damageCostCents` (scaled by load if intended) and either drop the extra roll or document that the outcome is a risk ceiling, not a guaranteed bill. Keep the condition loss and downtime.

## Evidence

Source-verified: `engine/harvest.ts#rockIngestionOutcome`,
`engine/crop-completion-harvest.ts#postHarvestLedger` (lines ~482-545).
