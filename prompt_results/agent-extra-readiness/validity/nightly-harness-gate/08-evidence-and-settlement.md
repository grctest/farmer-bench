# Evidence and settlement

Stage: does a fixed-seed regression produce an observable release block, or is the artifact advisory?

## Observed behavior

- A fixed-seed regression that **fails absolute checks or minimum counts** becomes an observable block:
  - `--nightly --master-seed 1 --examples 4 --driver-samples 1 --require-minimums` → `blocked: true`, exit 1.
  - `--nightly --master-seed 1 --examples 0 --driver-samples 0 --check /tmp/bogus.json` → `artifactCheck.matched: false`, exit 1.
  - `runReleaseWorkflow` records the first nonzero step and `blockedBy` (`scripts/release.ts`), and its `checks` list records `nightly-gate` with its exit code when reachable.
- A fixed-seed regression that **keeps all absolute invariants, exploit margins, metamorphic relations, end-to-end checks and driver band membership passing** (e.g., an in-band behavioral drift) produces `blocked: false` and exit 0 because nothing compares the new report hash or driver navs to a committed nightly artifact. The artifact is written but advisory in that case.

## Works

- The gate is not advisory on hard failures: blocked reports and below-minimum counts exit nonzero and abort the release step sequence.
- `dist/release.json` includes a `nightly` block (`blocked`, `reportHash`) and step exit codes when the collection is publishable.

## Broken or missing

- **In-band regressions are invisible.** No committed nightly baseline is compared (`--check` is not wired; `dist/` is gitignored), so the nightly artifact does not detect drift that absolute checks tolerate. This is the "suspected dead/advisory seam" confirmed for the baseline-comparison half.
- **Settlement is incomplete when the embedded nightly blocks in `--collect`:** the dedicated `nightly-gate` step and `dist/nightly-report.json` never run, and `dist/release.json` is not written (collection not publishable → early return in `writeReleaseJson`). The release is blocked but the reviewable artifact is absent.
- The nightly evidence reported by `collectVerifiedNightlyEvidence` has a self-declared `baselinePass` and is not tied to `evaluateRecomputedBaselineReleaseGate` on the collect path (stage 6).
- `get_validity_status` does not expose any of this to the agent (stage 1).

## How to fix

- Compare the nightly artifact (reportHash + seedSetHash and/or per-driver navs) against a committed baseline in the release step.
- Ensure blocked runs still emit a `dist/release.json` (or a blocked evidence file) that names the nightly gate and includes the report hash.
- Fold the recomputed baseline verdict into V11 and expose the nightly summary through `get_validity_status`.

## Evidence

- Runtime-probed: below-minimum exit 1, bogus `--check` exit 1, full seed-1 run `blocked: false` exit 0.
- Source-verified: `src/farmbench/validity/nightly-harness.ts:341-367,432-442`; `scripts/validity-gates.ts:177-276`; `scripts/release.ts:175-186,472-533`; `src/farmbench/validity/evidence.ts:286-300`.
