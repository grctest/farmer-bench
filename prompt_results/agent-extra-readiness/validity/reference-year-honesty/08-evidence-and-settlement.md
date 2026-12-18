# Stage 8 - Evidence and settlement

Question: does a fixed-seed 365-day year produce an observable pass/fail from the drift check, or is
recomputation cosmetic? And does the reference-year verdict surface as a gating status in
`scripts/validity-gates.ts` / `scripts/release.ts#runReleaseWorkflow`, or only as console output?

## What the code does

### Drift verdict is observable, not cosmetic

`scripts/check-reference-year.ts` recomputes three 365-day dispatcher runs (1,460 ticks each), twelve
sales-mechanic scenarios and 120 paired lens counterfactuals, accumulates named `problems`, and
exits `1` with `Reference year drift detected:` plus each problem (lines 374-381). A pass prints
`Reference year verified (...)` (lines 394-397). `bun run reference:check` is in the aggregate
`check` chain (`package.json` line 15), and `reference-check` is a `RELEASE_COMMANDS` step
(`scripts/release.ts` line 184), so a nonzero exit sets `blockedBy` and prevents
`lastSuccessfulRelease` from advancing (release.ts lines 291-302, 314-330).

### But it is not a validity gate

- `scripts/validity-gates.ts#runCollection` (lines 588-708) builds evidence from `--base`,
  calibration, archives, exploit probes, security and the live coverage contract. It has no input
  from `check-reference-year.ts`, and its `publishable` is
  `report.publishable && verifiersSatisfied && performanceParity.pass` (lines 686-687).
- V5 is `ReferencePolicyEvidence` (`src/farmbench/validity/gates.ts` lines 175-179), evaluated by
  the private `evaluateReference` (lines 933-946) from whatever `v5` object the operator put in the
  evidence file. There is no `verifyReference` hook in `ValidityVerifiers`
  (`gates.ts` lines 140-162) and no reference producer in
  `src/farmbench/validity/production-verifiers.ts`.
- `dist/validity-evidence-input.json`, the `--base` file the release workflow passes
  (`scripts/release.ts` lines 140-157), is not produced by any committed script. V5 evidence is
  therefore hand-authored operator JSON.
- `src/farmbench/validity/reference-sample.ts#collectPartialReferenceEvidence` is the only in-src
  helper that would attest the artifact by sampling, and it has no production caller: its only
  non-test reference is the barrel export `src/farmbench/public/ops-validity.ts` line 106. Its
  `gate` field (`ReferenceSampleGate`, verdict `pass|fail|not-evaluated`) is not a
  `ValidityGateResult` and is consumed by nothing.

### Ordering: validity can be published before reference drift is seen

`RELEASE_COMMANDS` runs `validity-gates` -> `validity-publish` -> `nightly-gate` ->
`reference-check` -> golden -> ... (`scripts/release.ts` lines 140-190). If reference drift is found
after `validity-publish`, the collection artifact is already `publishable: true`, and
`writeReleaseJson` (lines 452-527) still writes `dist/release.json` with
`validity.publishable: true`, `ok: false` and `blockedBy: "reference-check"`. The final release is
blocked, but the validity evidence that a downstream reader consumes was already emitted.

### Self-check cannot pass

`scripts/validity-gates.ts#runSelfCheck` calls `collectAutomatedValidityEvidence` with only
secret-scan inputs (lines 375-380), which fills V6/V7/V9/V13 and architecture but never V1-V5 or V8
(`src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence` lines 458-506).
`validityReleaseReport` requires every returned gate to pass and marks a missing section failed
(`gates.ts` lines 540, 609-618, 1140-1142). `pass` includes `release.publishable` (lines 425-429),
and the CLI exits `1` when `pass` is false (lines 109-116). With V5 absent, `--self-check` can never
exit 0.

## What works

- The reference check is a real recomputation with a real exit code, wired into both `check` and
  release, so it is observable and blocks the final release.
- Lens recomputation verifies the priced delta, both hashes, the metric, the seed and a positive
  delta; all committed lens entries currently pass.
- The dashboard readouts are honest about what they cannot prove: `buildLensEvidence` marks the delta
  sign `unsupported` and hashes `not-replayed` (`src/_elysia/app/src/lens-evidence.ts` lines
  138-182), and `buildBaselineEvidence` marks every supplied NAV/hash `not-recomputed`
  (`src/_elysia/app/src/baseline-evidence.ts` lines 49-135).

## What is broken or missing

- The reference-year verdict never reaches the V5 gate or `farmbench publish`; it is a separate
  release command, after the publication evidence is emitted (`RYH-03`, `RYH-01`).
- `--self-check` is permanently red without externally-authored evidence (`RYH-09`).
- No component persists the reference check's verdict as machine-readable evidence; only the exit
  code and console text exist (`--explain` prints attempt diffs only - `RYH-11`).
- The settlement side of the reference year is thin: every committed attempt has zero harvested
  crop lots and a `completed` outcome with a large loss, so the year proves determinism of an
  unharvested season rather than settlement of a harvested one (`RYH-05`).

## Findings opened in this stage

- `RYH-03` - reference drift is not part of validity evidence; publish artifact can precede it
  (Medium).
- `RYH-08` - partial reference attestation published but uncalled (Medium).
- `RYH-09` - `--self-check` pass is unreachable (Medium).

## Fix sketch

Add `verifyReference` to `ValidityVerifiers` and have `createProductionVerifiers` build it from
`computeReferenceAttempts()` plus the artifact (or from `collectPartialReferenceEvidence` with the
artifact read through a validated schema). Then V5 is recomputed, `validity-publish` cannot pass
while the reference drifts, and the separate `reference-check` step becomes a redundant early
warning rather than the only enforcement. Drop `release.publishable` from the self-check `pass`
(or supply the missing sections) so `--self-check` is a usable green gate.
