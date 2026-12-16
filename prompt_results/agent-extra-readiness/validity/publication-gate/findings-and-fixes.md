# Findings and fixes - publication gate

Severity: Critical / High / Medium / Low. Every finding cites a file/symbol pair
and its caller chain, or a probe result.

## Critical

### C1. Release workflow requires an evidence file no committed script produces

- Where: `scripts/release.ts:17` (`VALIDITY_EVIDENCE_INPUT`), consumed at
  release.ts:141-157 in the `validity-gates` command.
- Why it matters: `runCollection` catches a read failure and returns 1
  (`scripts/validity-gates.ts:596-608`), so on a clean checkout the release
  stops at the validity step with "Unable to read base validity evidence".
- Fix: add a producer step (e.g. `scripts/build-validity-evidence-input.ts`)
  that assembles V1-V5/V8 from a committed season/reference artifact, or commit
  a template and make release regenerate it; register it as the step before
  `validity-gates` in `RELEASE_COMMANDS`.

## High

### H1. V12 never enters the `farmbench publish` decision

- Where: `src/farmbench/validity/gates.ts#evaluateValidityGates` emits V12 only
  when `evidence.disclosure` exists (gates.ts:576-587), and no release step
  produces disclosure evidence (`scripts/validity-gates.ts#runCollection` has no
  `v12` input; `scripts/release.ts#RELEASE_COMMANDS` has no disclosure step).
- Why it matters: seed-commitment, prompt-parity and profile-parity checks
  (`src/farmbench/validity/disclosure.ts#evaluateDisclosureGate`) can never
  block publication. V11, by contrast, is emitted because the production
  verifier supplies `verifyNightly` (gates.ts:479-494), so the nightly gate does
  reach publish.
- Fix: generate disclosure evidence in the collection step (commitment from the
  operator seed, parity from two adapter transcripts on one seed) and pass it
  through `--base`, or make V12 mandatory via a production verifier.

### H2. V8 accepts an unverified `waived: true`

- Where: `src/farmbench/validity/evidence.ts#parseCalibrationEvidence`
  (evidence.ts:588-592) and `src/farmbench/validity/gates.ts#evaluateCalibration`
  (gates.ts:981-1002).
- Why it matters: a hand-authored evidence file can pass an out-of-band metric
  with no scoped `CalibrationDeviationReview`; the gate never re-derives the
  waiver (`src/farmbench/validity/calibration.ts#deviationReviewFor` is not
  called on the publication path).
- Fix: in `evaluateCalibration`, accept `waived` only together with a
  `bandId`+`sourceId`+`observed` tuple, and re-check it with
  `deviationReviewFor(result, CALIBRATION_DEVIATION_REVIEWS, asOf)` inside V8
  (pass the reviews through `ValidityEvidence.v8`).

### H3. V4 and V5 can pass on asserted values only

- Where: `src/farmbench/validity/gates.ts#evaluateGolden` (gates.ts:892-905) and
  `#evaluateReference` (gates.ts:908-921); no matching hook in
  `#ValidityVerifiers` (gates.ts:127-156).
- Why it matters: six caller-supplied booleans and `{ticks:1460, navCents,
  viable:true}` pass with no run behind them.
- Fix: add `verifyGoldenCoverage?: () => GoldenCoverageEvidence | null` and
  `verifyReferencePolicy?: () => ReferencePolicyEvidence | null` to
  `ValidityVerifiers`, implement them from the golden canary
  (`tests/golden/canary-hashes.ts`) and `scripts/reference-year-common.ts`, and
  fail V4/V5 when absent.

## Medium

### M1. `evaluateValidityGates` defaults to no verifiers

- Where: gates.ts:472-474 (`verifiers: ValidityVerifiers = {}`), exported
  through `src/farmbench/public/ops-validity.ts:88`.
- Why it matters: library callers get a "report" where V2/V4/V5/V8/V10 can pass
  on self-attested evidence; V1/V3/V6/V7/V9/V13 fail, so it cannot publish, but
  the partial pass is misleading.
- Fix: remove the default and require the argument, or return an explicit
  `verifierless: true` marker that `validityReleaseReport` refuses.

### M2. No verifier provenance in the machine-readable output

- Where: `scripts/release.ts#writeReleaseJson` (release.ts:488-509) records only
  step names/exit codes and the collection `publishable`/`missing` fields.
- Fix: copy the per-gate `evidence` strings (or a `verifiedGates` list) from
  `validityReleaseReport` into `dist/release.json`.
