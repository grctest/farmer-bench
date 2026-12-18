# 05 · V9 record: `capabilityEnforcementReport`

## What the docs say

`lat.md/validity-evidence.md#Capabilities and disclosure` (line 29) calls
`capabilityEnforcementReport` "the V9 evidence record: it requires both declared
and exposed tool lists, measures the boundary from them, and fails closed
without them (no boolean fallback)". `lat.md/validity.md#Publication and
validity#Authority evidence` (line 83) adds that `authorityLiveness`,
`architectureGateEvidence` and `errataGateEvidence` are advisory and that
"`pass` still depends only on declared tools, forbidden capabilities and
exposed secrets."

## What the code does

`capabilityEnforcementReport` (`src/farmbench/validity/capabilities.ts:329-378`):

1. `capabilityMatrix()` - three regex probes over tool names/descriptions
   (`capabilities.ts:42-104`).
2. `authorityLivenessGate()` - advisory; calls `assertAuthorityMapCoverage()`
   then summarizes `AUTHORITY_ENTRIES`.
3. `secretExposureScan(input.publicPayloads ?? [], input.secrets ?? [])`.
4. `measureToolBoundary` only when both declared and exposed lists are arrays;
   otherwise `declaredToolsOnly = false`.
5. `pass = declaredToolsOnly && forbiddenCapabilities.length === 0 && exposedSecrets.length === 0`.
6. Attaches `authorityLiveness`, `architectureGateEvidence` and
   `errataGateEvidence` as optional fields.

The interface also accepts `declaredToolsOnly?: boolean`
(`capabilities.ts:330`) - and **never reads it** (M-3). `pass` is computed from
the measured value only.

`aggregatePreflightChecks` (`capabilities.ts:221-274`) has the same dead
`declaredToolsOnly` input and no production caller; it is exercised only by
`tests/unit/validity/scoring-validity.test.ts:519-550`.

## What works

- The boolean fallback is genuinely gone: `capabilityEnforcementReport({})`
  returns `declaredToolsOnly: false`, `pass: false`.
- The report is built from measured boundary inputs when they are supplied, and
  a one-sided list fails closed.
- The secret labels are digests, never values (`capabilities.ts:144-146`).
- The authority-liveness field is shape-checked before publication
  (`src/farmbench/validity/gates.ts:370-392`,
  `src/farmbench/validity/publish-gate.ts:115-116,133-135`).

## What is broken or missing

1. **The record is vacuous when fed the live lists** (H-1/H-2): the boundary is
   tautological and the secret scan has empty inputs on the release path.
2. **Dead `declaredToolsOnly` input** (M-3). Two unit tests still pass it and
   expect it to matter:
   - `tests/unit/validity/scoring-validity.test.ts:354-376` expects
     `capabilityEnforcementReport({ declaredToolsOnly: true, publicPayloads: [...] }).pass`
     to be `true`. The implementation returns `false` (no lists → measured
     null). That test fails against the current code and contradicts
     `lat.md/validity-evidence.md` ("no boolean fallback").
   - `tests/unit/validity/recompute.test.ts:213-243` uses it correctly with
     real lists.
3. **Advisory metadata with no consumer** (L-1): `architectureGateEvidence`
   and `errataGateEvidence` are produced (`capabilities.ts:369-376`) but never
   read anywhere in `src/` or `scripts/` (grep finds only the producers and the
   interface declaration). `authorityLiveness` is consumed only by
   `publish-gate.ts:116` for a display field. None enters a gate verdict, as
   documented - but then the fields are dead weight on the record.
4. **The record cannot distinguish a stub from a measurement** (H-3):
   `CapabilityEnforcementReport`/`SecurityGateEvidence` carry no provenance
   marker (`measured`/`supplied`), no tool lists and no scan inputs. Two records
   with identical fields are indistinguishable whether produced by the live
   registry or typed by hand. The dashboard's `provenanceRecordRow`
   (`src/_elysia/app/src/validity-summary.ts:343-382`) treats `stub` as a finding
   - but nothing in the pipeline ever computes `recordSource`; the run route
   supplies no `recordSource`, so the row is always `unavailable`.

## Fixes

- Remove the `declaredToolsOnly` input (or honor it only as a *lower bound*
  that can never raise a measured result) and update
  `tests/unit/validity/scoring-validity.test.ts:354-376` to match the
  fail-closed contract.
- Add a provenance discriminator to `CapabilityEnforcementReport` and
  `SecurityGateEvidence`, e.g. `source: 'measured' | 'supplied'`, set to
  `measured` only by `collectAutomatedValidityEvidence`/`createProductionVerifiers`,
  and have `evaluateSecurity` reject `supplied` records unless the verifier
  reproduces every field (including secrets and tool lists).
- Carry `undeclaredTools`/`missingTools` through the record (see 03).
- Either wire `architectureGateEvidence`/`errataGateEvidence` into a gate or
  delete them; do not attach unread evidence to the record that claims to
  prove security.
