# Findings and fixes - rankability and minimum sample

## High

### H1. V2 accepts a harness replacement with a different seed

- Where: `src/farmbench/validity/gates.ts#evaluateOutcomes`
  (gates.ts:836-842): the failure condition is
  `requiresSameSeedReplacement(status) && replacementSeedSame !== true &&
  replacementOfRunId === undefined`. A row with `replacementOfRunId` set but
  `replacementSeedSame: false` passes.
- Why it matters: `lat.md/scoring.md` and the retention policy require a
  same-seed replacement; V2's own evidence text says "only same-seed harness
  errors are excluded".
- Fix: fail when `requiresSameSeedReplacement(status)` and
  `replacementSeedSame !== true` regardless of `replacementOfRunId`, and
  require both fields to be consistent when present.

### H2. Harness replacement is not reachable from the season workflow

- Where: `src/farmbench/season/manager.ts#replaceHarnessFailedAttempt`
  (manager.ts:280) is exported only via `src/farmbench/public/ops-season.ts:47`;
  `assertSeasonCloseable` requires a replacement but no CLI command creates one.
- Fix: add a `season replace-attempt --failed <id> --replacement <id>` route in
  `src/farmbench/season/cli.ts` (or auto-create on resume) so closure does not
  depend on a library call.

## Medium

### M1. `allowExcluded` produces an unlabelled ranked board

- Where: `src/farmbench/runner/results.ts#buildLeaderboard`
  (results.ts:1092-1109).
- Fix: stamp `auditView: true` (or `ranked: false`) on the returned board when
  `allowExcluded` is set, and type it so consumers cannot treat it as official.

### M2. Mixed NAV basis is accepted silently

- Where: results.ts:1180-1188 (`navBasis: 'mixed'`).
- Fix: reject mixed basis unless `allowMixedBasis: true`, or force one basis
  through `rankedTerminalNav`.

### M3. Outcome-less records rank

- Where: `shouldExcludeFromRanking` rule 4 (rankability.ts:83-84) only excludes
  a defined non-rankable outcome.
- Fix: treat an undefined outcome as non-rankable.

## Low

### L1. `verification` alias can silently shadow `delegatedReview`

- Where: `record.delegatedReview ?? record.verification`
  (rankability.ts:77-79).
- Fix: reject a record carrying both with different contents.
