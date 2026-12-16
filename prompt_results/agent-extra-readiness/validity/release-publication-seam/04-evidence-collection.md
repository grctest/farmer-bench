# Stage 4 - Evidence collection

## Does `collectSeasonEvidence` include V1-V9 status and dominance seeds?

**V3/V6/V7 only (source-verified).**

`collectSeasonEvidence(attempts, dominanceSeeds = 4)`
(reports.ts:494-517) returns:

- `archives` from `checkSeasonAttemptArchives` (V3-style: checksum, required
  records, report-vs-saved-score);
- `exploits` from `collectExploitSuiteEvidence` (V6);
- `dominance` from `collectDominanceEvidence(dominanceSeeds)` (V7);
- `pass` from `seasonValidityEvidencePass`, which requires archives pass, a
  non-empty fully passing exploit suite with zero score-breaking bots, and a
  >= 4-strategy/>= 4-seed dominance sweep with no obvious risk-free winner
  (reports.ts:559-579).

Missing: V1 fairness, V2 outcome handling, V4 golden, V5 reference, V8
calibration, V9 security, V13 coverage. Those must come from
`validity-gates --collect` or the operator.

## Dominance seeds

`dominanceSeeds` defaults to 4, and anything below 4 throws
`RangeError('season validity evidence requires at least 4 dominance seeds (V7 minimum)')`
(reports.ts:503-507). So the default already meets V7's minimum
(`evaluateDominance` requires strategies >= 4 and seeds >= 4, gates.ts:960-963);
no override is needed, and there is no way to go below 4 through this helper.
