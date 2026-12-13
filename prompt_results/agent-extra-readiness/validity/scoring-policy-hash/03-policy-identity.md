# Stage 3 - Policy identity

Confirm `SCORING_POLICY_HASH` already binds both haircut tables and `SCORING_POLICY_VERSION`, so source editing is not the test.

## What the hash binds

`src/farmbench/engine/scoring.ts:1151-1160`:

```ts
canonicalHash({
  version: SCORING_POLICY_VERSION,          // 'farmbench-scoring-v3'
  forcedHaircuts: FORCED_LIQUIDATION_HAIRCUTS,
  holdingHaircuts: RAW_HAIRCUTS,
  outcomeBasis: { completed: 'holding', other: 'forced' },
  qualityBasis: {
    soilCentsPerAcre: SOIL_QUALITY_CENTS_PER_ACRE,
    standingCentsPerPoint: STANDING_CENTS_PER_POINT,
    honeyGradeBookCents: HONEY_GRADE_BOOK_CENTS,
  },
})
```

Confirmed: both haircut tables and the version are inside the digest. Editing a haircut changes the hash, as the prompt assumes.

## What the hash does not bind

Other exported score-affecting constants in the same module:

- `NAV_BUCKET_BASES` (`:142`) and the bucket producer tables `NAV_BUCKET_PRODUCERS` (`:216`) / `ENVIRONMENTAL_QUALITY_PRODUCERS` (`:547`).
- `RESIDUE_NAV_PASS_CREDIT_CENTS` / `RESIDUE_NAV_FAIL_WRITE_DOWN_CENTS` / `RESIDUE_NAV_BUCKET_CAP_CENTS` (`:589-593`).
- `LIQUIDATION_WINDOW_DAYS` (`:1609`) and `DEFERRED_SALE_SETTLEMENT_RISK_PCT` (`:1612`), both consumed by terminal settlement/deferred-sale pricing.

A change to any of these moves NAV or the terminal payout but leaves `SCORING_POLICY_HASH` byte-identical, contradicting the comment "Hash of every score-affecting policy input" (`:1143-1150`) and the doc claim that "any policy edit invalidates provenance" (`lat.md/provenance-integrity.md:15`).

## What works

The central haircut policy - the explicit subject of the lens - is bound, and the version string is bound transitively.

## What is broken or missing for an agent

1. The identity is incomplete for score-affecting policy (High).
2. There is no check that every exported score constant appears in the hash; a new constant can be added silently.
3. No test pins the hash value or the version, so a change is only visible through provenance drift.

## How to fix

- Build the hash from one exhaustive `SCORING_POLICY_INPUTS` record and add a test that every exported scoring constant is either in the record or on a documented exclusion list (same pattern as calibration source coverage).
- Pin the expected hash in a test so any change requires a deliberate update and version bump.

## Evidence class

Source-verified. Runtime not re-probed.
