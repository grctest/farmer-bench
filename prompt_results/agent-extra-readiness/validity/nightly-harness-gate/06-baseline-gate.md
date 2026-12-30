# Baseline gate

Stage: is baseline regression evidence evaluated and does it feed the V1–V9 decision via `evaluateValidityGates`?

## What the code does

- `lat.md/validity-evidence.md#Baselines` promises operator baselines are recomputed and block release (`evaluateBaselineReleaseGate`, `evaluateRecomputedBaselineReleaseGate`).
- `COMMITTED_BASELINE_GATE_INPUT` is pinned in `src/farmbench/validity/baselines.ts:110-133`.
- `scripts/validity-gates.ts#runCollection` parses `--baseline committed`, evaluates `evaluateRecomputedBaselineReleaseGate(COMMITTED_BASELINE_GATE_INPUT)` and returns exit 1 when `!baselineGate.pass` (`scripts/validity-gates.ts:662`, `:734`), and includes `baselineGate` in the output.
- `scripts/release.ts` passes `--baseline committed` to the `validity-gates --collect` step (`scripts/release.ts:143-159`).
- V11's check is `evaluateNightly` (`src/farmbench/validity/gates.ts:744-767`), which requires `nightly.baselinePass === true` and a matching recomputed nightly verifier.

## What works

- Baseline regression evidence **is** evaluated on the release path via the collect step, and a failing recompute makes that step exit nonzero, which blocks the release (`runReleaseWorkflow` sets `blockedBy` to the first nonzero step).
- V11 is emitted only through the nightly path and fails closed on `blocked`, `baselinePass=false`, small counts, missing verifier or a recomputed mismatch; probed directly against `evaluateValidityGates` (pass / blocked / baselineFail / noVerifier / small / recomputeMismatch all behaved as specified).

## Broken or missing

1. **`baselinePass` is tautological.** `collectVerifiedNightlyEvidence` (`src/farmbench/validity/evidence.ts:286-300`) sets `baselinePass = !report.blocked && report.examples >= NIGHTLY_EXAMPLE_COUNT && ...`; that is a restatement of the nightly report, not a comparison to any baseline.
2. **The recomputed baseline gate is not folded into V11 on the release path.** `runCollection` computes `baselineGate` but then calls `createProductionVerifiers({...productionInputFromArgs(args), collectHarnessEvidence: true})` without `baselinePass` (`scripts/validity-gates.ts:700-704`), even though `ProductionVerifierInput.baselinePass` exists and is ANDed into nightly evidence (`src/farmbench/validity/production-verifiers.ts:68-71,155-164`).
3. **The publish step does not pass `--baseline`.** `RELEASE_COMMANDS`' `validity-publish` command (`scripts/release.ts:161-174`) runs `farmbench publish ... --collect-harness` with no `--baseline`, so `evaluatePublicationGate` evaluates `baseline` as `undefined` and V11's baseline dimension again comes from the tautological flag (`src/farmbench/validity/publish-gate.ts:103-121`).

## How to fix

- Pass `baselinePass: baselineGate.pass` into `createProductionVerifiers` in `runCollection` (and `runSelfCheck`) so V11 reflects the recomputed operator-baseline gate.
- Pass `--baseline committed` in the `validity-publish` release step.
- Replace the tautological `baselinePass` in `collectVerifiedNightlyEvidence` with an actual comparison to a committed nightly baseline artifact (see stage 5).

## Evidence

- Source-verified: `src/farmbench/validity/evidence.ts:286-300`; `src/farmbench/validity/production-verifiers.ts:68-71,143-164`; `src/farmbench/validity/publish-gate.ts:103-121`; `scripts/validity-gates.ts:662,700-704,734`; `scripts/release.ts:143-174`; `src/farmbench/validity/gates.ts:744-767`.
- Runtime-probed: `evaluateValidityGates` V11 matrix (pass/blocked/baselineFail/noVerifier/small/recomputeMismatch).
- Not-observed: end-to-end recompute of the 365-day committed baselines in this pass (single 365-day driver is ~38 min; time-bound).
