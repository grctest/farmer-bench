# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce an observable pass/fail from the drift check, or is recomputation cosmetic?

## What works

- `bun run reference:check` is an observable binary verdict: it exits 1 with per-problem lines on drift and prints `Reference year verified (3 seeds, 1 fields, 12 scenarios)` on success (`check-reference-year.ts:376-397`).
- It is genuinely gating: it is part of the aggregate `check` chain (`package.json:15`), and a `RELEASE_COMMANDS` step in `scripts/release.ts:186-190`; `runReleaseWorkflow` records `blockedBy` on the first nonzero step (`release.ts:290-301`).
- The check is read-only: partial flags never write the artifact (`lat.md/scripts-and-tooling.md#Reference-year partial checks`; the script only reads).

## What is broken or missing for an agent

1. **The V5 gate is not connected to this evidence.** `ReferencePolicyEvidence` (`src/farmbench/validity/gates.ts:137-142`) is consumed only by `evaluateReference` (`:841-854`), which trusts `viable: boolean` and a finite `navCents`. No script emits V5, and the reference-year check does not import the validity gates. So the mandatory publication gate is self-attested while a real recomputation runs beside it.
2. **The reference-year verdict is not surfaced in the V-gate report.** `scripts/validity-gates.ts` never imports `check-reference-year.ts`; the result appears only as a separate release step / `dist/release.json` entry.
3. **No settlement artifact ties a seed to a published reference result.** The check compares against the committed JSON, but the only public `referencePolicy` input is whatever the operator writes.
4. Runtime not re-probed: no claim is made about the wall-clock cost of the three-seed year.

## How to fix

- Have `scripts/reference-year-common.ts#computeReferenceAttempts` emit `ReferencePolicyEvidence` (ticks from the run, `navCents` from the terminal score, `viable` from a completion/bankruptcy check) and feed it into `buildValidityEvidence`.
- Include the reference-year verdict as a named section of the validity collection output.
- Keep the profitability floor as claim-consistency only; do not add a profit floor to V5.

## Evidence class

Source-verified. Runtime not re-probed.
