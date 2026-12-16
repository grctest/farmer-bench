# Findings and fixes - errata rerun and retention

## High

### H1. Retention's "same seed" check is a season-identity check

- Where: `src/farmbench/validity/retention.ts#assertReplacementChain`
  (retention.ts:99-111) passes
  `sameSeed: failed.seasonId === replacement.seasonId` into
  `assertReplacementOnlyForHarnessError` (74-97), whose parameter is a
  caller-supplied boolean; `RetainedEvidenceRecord` has no seed field.
- Why it matters: a direct caller of the public retention helper can replace a
  harness failure with a different seed and pass.
- Fix: add `seed` to `RetainedEvidenceRecord` and compare
  `failed.seed === replacement.seed` inside
  `assertReplacementOnlyForHarnessError`; drop the boolean parameter.

### H2. Rule-change rerun is enforced only by the release wrapper

- Where: `scripts/release.ts#evaluateRuleChangeRerun` is the only caller of
  `requiresRerunForRuleChange`; `farmbench publish`
  (`src/farmbench/cli.ts:275-306`) and `writeSeasonReport`
  (`src/farmbench/season/reports.ts:592`) never consult it.
- Why it matters: old evidence can be republished through the tool surface
  after a rule change; the errata register's `requiresRerun` is advisory
  (`errataGateEvidence`, capabilities.ts:363-370).
- Fix: make the rerun verdict part of `ValidityEvidence` (e.g. a V-check or a
  `ruleChangeRerun` section) so `evaluatePublicationGate` fails on stale
  evidence, and consult `ERRATA_REGISTER` there.

## Medium

### M1. Adapter drift reaches a decision only through V12

- Where: `detectAdapterDrift` → `assertSameAdapterEntry` → V12
  (disclosure.ts:191), and V12 evidence is never produced in release.
- Fix: call `assertSameAdapterEntry` from `writeSeasonReport` for every
  manifest pair sharing a model key, or extend
  `reports.ts#assertNoAdapterDrift` to include rules/catalog/scoring hashes.

### M2. Leaderboard drift check omits rules, catalog and scoring

- Where: `assertNoAdapterDrift` (reports.ts:277-301) hashes provider, modelKey,
  promptTemplateHash, modelSettings, stance, inspectionProbability.
- Fix: add `rulesHash`, `catalogHash`, `scoringHash` (and `engineBuildHash`), as
  `detectAdapterDrift` does.

### M3. `writeSeasonReport` validates replacements only when attempts are passed

- Where: `SeasonReportWriteOptions.attempts` is optional
  (reports.ts:582-585, 598-600).
- Fix: make it required when any manifest carries `replacementOfRunId`, or read
  the season manifest by path.

## Low

### L1. Errata version policy is not consulted anywhere

- Where: `ERRATA_VERSION_POLICY.correctionKinds` and
  `overwriteHistoricalEvidence` have no reader outside `errataGateEvidence`.
- Fix: use the policy in the release rerun decision (e.g. refuse to overwrite a
  manifest whose erratum kind is E2).
