# Verifiers and evidence completeness

## Intent

`lat.md/validity.md#Independent verifiers`: "Gates accept verifiers so
published evidence is recomputed, not trusted; V1, V3, V9 and V13 fail closed
without them." `lat.md/validity-evidence.md#Automated evidence assembly`:
`validityEvidenceComplete` requires a publishable report with every mandatory
gate id present by default.

## Current implementation

- `validityReleaseReport` (`src/farmbench/validity/gates.ts:609-618`) sets
  `publishable = results.every(pass)`. With no verifiers, V1 and V3 fail closed
  (`evaluateFairness` needs `recomputeCommittedSeedSetHash`,
  `recomputeCommittedRulesHash`, `recomputeCommittedScoringHash` and
  `verifyFairness`; `evaluateArchives` needs `verifyArchive`), as do V6, V7, V9,
  V13 when their verifiers are absent (`gates.ts:948-1129`).
- `MANDATORY_GATE_IDS` is V1-V9 plus V13 (`gates.ts:325-336`); V10-V12 are
  conditional. `validityEvidenceComplete`
  (`src/farmbench/validity/evidence.ts:417-426`) first requires
  `report.publishable`, then every mandatory id present; `requireAllGates:
  false` restores the legacy nine-result check.
- The publication CLI always injects V10 (`publish-gate.ts:171-183`), so the
  conditional set is complete on that path. The strict profile additionally
  requires all thirteen ids (`gates.ts:340-361`); the default profile does not.
- `capabilityEnforcementReport({})` with no declared/exposed tool lists fails
  closed: `measureToolBoundary` is not called, `declaredToolsOnly` is false and
  `pass` is false (`src/farmbench/validity/capabilities.ts:329-378`).

## Runtime probe

The probe evidence carried only a V1 section and no verifiers beyond the board
count. `evaluatePublicationGate` returned `allowed: false` with
`reason: "gates failed: V1,V2,V3,V4,V5,V6,V7,V8,V9,V13,V10,V11"` and
`publishable` false. V1 and V3 failed with their verifiers reported
`present`/`unavailable` rather than passing. `runtime-probed`.

## Assessment

- Missing verifier fails its gate closed: **holds** (source + runtime).
- Missing evidence section is rendered as a failing gate, not skipped:
  **holds** - absent sections produce `pass:false` with "required evidence was
  not supplied" (`gates.ts:1139-1142`).
- Completeness requires a publishable report: **holds**.
- V10 guaranteed on every publication path: **holds for the CLI**, which
  injects it; library callers of `validityEvidenceComplete` can still be
  "complete" without V10 because it is conditional by design - see F2.
- Strict profile is opt-in: the function default is `'default'`
  (`publish-gate.ts:63-68`); V11/V12 can be absent there - see F3.
