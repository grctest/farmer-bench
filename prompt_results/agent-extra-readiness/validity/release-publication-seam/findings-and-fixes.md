# Findings and fixes - release publication seam

## High

### H1. `writeSeasonReport` can write an ungated report

- Where: `src/farmbench/season/reports.ts#writeSeasonReport`
  (reports.ts:592-636) takes `release?: ValidityReleaseReport` optionally and
  only calls `assertPublishableValidity` when it (or `report.validity`) exists.
- Why it matters: the documented guarantee is that reports "carry validity
  evidence"; the function happily writes one without any.
- Fix: make the validity report (or an explicit `ungated: true` opt-out that
  stamps `ranked:false`) required, and call `validityReleaseReport` inside the
  report path when the caller supplies evidence.

### H2. `collectSeasonEvidence` collects only V3/V6/V7

- Where: `src/farmbench/season/reports.ts#collectSeasonEvidence`
  (reports.ts:494-517).
- Why it matters: the name and docs suggest V1-V9 status; a report built from it
  cannot prove fairness, outcome handling, golden coverage, reference, calibration
  or security.
- Fix: rename it `collectSeasonDeterministicEvidence`, or extend it to call
  `createProductionVerifiers` + `validityReleaseReport` and return the full
  report.

## Medium

### M1. Nightly runs twice: inside publish (via verifier) and again after it

- Where: `createProductionVerifiers` supplies `verifyNightly`
  (production-verifiers.ts:113-115) so V11 is evaluated during
  `validity-publish`; release.ts:170-182 then runs a second
  `validity:gates --nightly --require-minimums` step with no `--check`, so
  its artifact is written but never compared to a committed baseline.
- Fix: keep one run, compare it with `--check dist/nightly-report.json` (a
  committed baseline), and feed the same artifact into the evidence.

### M2. Report edge case: outcome-less manifests rank

- Where: `isRankable` rule 4 (rankability.ts:83-84) and
  `buildSeasonLeaderboard` (reports.ts:252-255) do not require a terminal
  status.
- Fix: require `manifest.outcome !== undefined` in the season filter.

### M3. Validity evidence and release validity must share gate ids, but not values

- Where: reports.ts:608-622 compares sorted id lists only.
- Fix: also require per-gate pass equality so a stored pass cannot sit beside a
  release fail for the same id.
