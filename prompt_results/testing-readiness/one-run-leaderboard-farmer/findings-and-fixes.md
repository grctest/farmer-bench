# Findings and fixes

Ranked by severity. All findings source-verified.

## F48-1 (Medium) — V10 is not mandatory in the release-gate API

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/validity/gates.ts#evaluateValidityGates`
  (`:534-536`), `#validityReleaseReport` (`:559-568`),
  `#MANDATORY_GATE_IDS` (`:287-298`); `src/farmbench/validity/evidence.ts#buildValidityEvidence`
  (`:154-156`).
- **Why:** V10 is appended only when `evidence.v10` exists, `publishable` is
  just `every(pass)` over emitted gates, and `MANDATORY_GATE_IDS` omits V10,
  V11 and V12. `buildValidityEvidence` omits `v10` unless a `rankedAttemptCount`
  is supplied. A caller that builds evidence directly and calls
  `validityReleaseReport` can therefore get `publishable:true` for a one-run
  board. The CLI path avoids this only because `evaluatePublicationGate`
  force-injects `v10` (`publish-gate.ts:157-159`). `lat.md/scoring.md:49`
  documents V10 as conditional, so this is a defense-in-depth gap rather than a
  spec violation.
- **Exact fix:** add `V10` (and optionally `V11`, `V12`) to
  `MANDATORY_GATE_IDS`, or make `validityReleaseReport` call
  `missingMandatoryGateIds(results.map(r => r.id))` and fail when non-empty;
  also set `v10` unconditionally in `buildValidityEvidence` (defaulting to `0`).
- **Positive regression:** `validityReleaseReport(buildValidityEvidence({...full evidence, no rankedAttemptCount}), verifiers)`
  returns `publishable:false` with V10 failing.
- **Negative regression:** a board with `runCount >= 5` per model still passes
  V10 and the rest of the gates unchanged.

## F48-2 (Low) — `stanceSeparability` absent fails open

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/validity/gates.ts:722-727`.
- **Why:** `stanceSeparable = stanceSeparability === undefined || separable === true`,
  so missing stance-separability evidence passes V1 instead of failing closed,
  unlike every other V1 input.
- **Exact fix:** make `undefined` fail (`stanceSeparability?.separable === true`)
  when the release profile requires it, or document the exception explicitly.
- **Positive regression:** V1 fails when stance evidence is absent under the
  strict profile.
- **Negative regression:** `separable: true` still passes.

## F48-3 (Low) — doc cites `lat.md/validity-evidence.md` coverage wording

- **Evidence class:** source-verified (cross-check only).
- **File/symbol:** `lat.md/validity-evidence.md` vs
  `src/farmbench/validity/evidence.ts#validityEvidenceComplete` (`:374-383`).
- **Why:** the doc promises evidence completeness is enforced; the code enforces
  it only over `MANDATORY_GATE_IDS` (V1-V9, V13), not the full strict set. This
  is the same root cause as F48-1 and is listed separately so the doc can be
  updated precisely.
- **Exact fix:** state in the doc that completeness covers the mandatory set and
  that V10-V12 are additionally required only by the strict profile / publish
  gate.
- **Positive regression:** doc statement matches `missingMandatoryGateIds`.
- **Negative regression:** none.
