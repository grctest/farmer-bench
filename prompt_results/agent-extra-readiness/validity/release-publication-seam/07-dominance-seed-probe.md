# Stage 7 - Dominance-seed probe

## Probe

Publish with `dominanceSeeds` below 4 and see whether the block comes from the
evidence collector or from V7.

## Result (source-verified)

- Collector: `collectSeasonEvidence(attempts, 3)` throws
  `RangeError('season validity evidence requires at least 4 dominance seeds
  (V7 minimum)')` before running anything (reports.ts:503-507). The default is
  4, so a caller must explicitly pass a smaller number to hit this.
- V7 gate: `evaluateDominance` requires `strategies >= 4 && seeds >= 4`
  (gates.ts:960-963), and additionally requires the verifier's recomputed
  values to equal the supplied ones (964-969).
- Production verifier: `createProductionVerifiers` calls
  `collectDominanceEvidence(4)` (production-verifiers.ts:108), so the
  recomputed seed count is fixed at 4.

## Verdict

Both layers block: the collector throws for < 4, and V7 would fail any declared
sweep with < 4 seeds even if the collector were bypassed. The brief's phrase
"the default is now 4" is confirmed: the default satisfies the minimum, and
the earlier thin default (if any) is gone.
