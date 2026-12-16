# Findings and fixes - V9 tool-boundary security

## High

### H1. Secret-exposure scan is vacuous on the release path

- Where: `src/farmbench/validity/capabilities.ts#secretExposureScan`
  (capabilities.ts:131-143) receives `input.secrets ?? []`; the release
  commands supply no `--secret`/`--public-payload`
  (`scripts/release.ts:140-157`; `publish-gate.ts#verifierInputFromArgs` only
  forwards them if the publish args contain them, and they do not).
- Why it matters: `exposedSecrets` is always empty in release, so V9 can never
  fail on a leaked credential; the documented "real credential values" evidence
  is absent.
- Fix: have the release pass the live operator secrets (from settings, never
  logged) plus the public artifacts being published as `--secret`/
  `--public-payload`, or make `capabilityEnforcementReport` require a non-empty
  secrets list for a release-grade report and fail otherwise.

### H2. V12 seed-disclosure/parity checks never run in any release path

- Where: `src/farmbench/validity/disclosure.ts#promptParityGate` is called only
  by `evaluateDisclosureGate`, which is called only by V12
  (`gates.ts:645-685`), which is emitted only when `evidence.disclosure` exists
  (gates.ts:576-587); no release step produces it.
- Why it matters: a leaked seed or a broken commitment cannot block a release.
- Fix: add a disclosure collection step (commitment from the operator seed via
  `buildSeedDisclosure`, parity from two adapter transcripts on one seed) and
  make V12 mandatory in the strict profile / release evidence.

## Medium

### M1. V9 does not compare submitted and recomputed reports field by field

- Where: `src/farmbench/validity/gates.ts#evaluateSecurity`
  (gates.ts:1012-1023) requires both to be `clean` but not equal.
- Fix: require `security.declaredToolsOnly === recomputed.declaredToolsOnly`
  and equal forbidden/exposed sets, as V1/V6/V7 do.

### M2. V9's forbidden-capability probes are heuristic

- Where: `probeNoSystemTools`/`probeNoSecretSchemas`/`probeNoOracleTools`
  (capabilities.ts:41-97) are name/description regex and schema substring
  checks.
- Fix: additionally enumerate the registered handler modules and assert each
  belongs to a declared domain (a allowlist rather than a denylist regex).

### M3. Advisory V9 fields can be mistaken for gates

- Where: `architectureGateEvidence`, `errataGateEvidence`, `authorityLiveness`
  (capabilities.ts:354-371) ride on the V9 record.
- Fix: keep them in a separate `advisory` object and document that `pass` never
  reads it (the docs already say so, the shape still invites confusion).
