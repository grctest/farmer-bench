# Stage 3 - Policy identity

## Does `SCORING_POLICY_HASH` already bind both haircut tables and the version?

**Yes (source-verified).** scoring.ts:1120-1130:

```ts
export const SCORING_POLICY_HASH = canonicalHash({
  version: SCORING_POLICY_VERSION,          // 'farmbench-scoring-v3'
  forcedHaircuts: FORCED_LIQUIDATION_HAIRCUTS,
  holdingHaircuts: RAW_HAIRCUTS,
  outcomeBasis: { completed: 'holding', other: 'forced' },
  qualityBasis: {
    soilCentsPerAcre: SOIL_QUALITY_CENTS_PER_ACRE,
    standingCentsPerPoint: STANDING_CENTS_PER_POINT,
    honeyGradeBookCents: HONEY_GRADE_BOOK_CENTS,
  },
});
```

`canonicalHash` is key-order independent, so the digest is stable across
insertion order.

## Live callers

`src/farmbench/runner/results.ts:668` (portable provenance) and
`results.ts:686` (via `config.scoringHash` in `resultProvenanceFingerprint`),
`src/farmbench/season/attempt.ts:337`, and
`src/farmbench/validity/production-verifiers.ts:104`.

## The limit the brief names

`FORCED_LIQUIDATION_HAIRCUTS` is inside the hash, so editing a source constant
is not a meaningful test of the hash's sensitivity - it will change the digest
by construction. The real question is whether the hash is *tied to behaviour*:
`outcomeBasis` is a hand-written description, not derived from
`scoreFarmRun`'s basis logic. A change to the terminal-basis rule in code would
not automatically change the hash unless the author also edits that literal.
