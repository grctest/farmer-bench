# Stage 02 — Difficulty application

## Promise

`applyDifficultyToState` scales cash with a balancing `cash`/`owner_equity` ledger entry so the opening balance still reconciles.

## Observed

`src/farmbench/runner/difficulty.ts#applyDifficultyToState` computes `delta = targetCash - cash`, posts a two-entry ledger transaction (`cash` against `owner_equity` with equal amounts) when `delta !== 0`, sets `finance.cashCents`, stamps `runConfig`, and scales owned-parcel market values.

Probe:

```
hard: cash 6500000, delta -3500000, ledger postings +1, ruleset realism_v1, obs noisy, shock undefined
stress: cash 4000000, delta -6000000, ledger postings +1, ruleset realism_v1, obs delayed, shock undefined
```

The debit and credit amounts are equal in `postLedgerEntry`, so the opening trial balance remains balanced. `shockFrequencyMultiplier` is omitted from `RunConfigState` for hard/stress because the stored field is bounded to `[0,1]`; the event system derives the tier multiplier from `runConfig.difficulty` (documented in the code comment and docs).

## Verdict

**Works.** Cash scaling, balancing entry and parcel-quality scaling are live.

## Fix

None.
