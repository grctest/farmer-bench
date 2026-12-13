# Nightly-harness-gate farmer - audit index

Lens: the seeded nightly validity artifact is actually reviewed and can block a release on regression.

## Overall verdict

**Conditional pass.** The nightly harness is live end-to-end: `runNightlyHarness` is called from `scripts/validity-gates.ts:195` and from `collectVerifiedNightlyEvidence` (`src/farmbench/validity/evidence.ts:238`), `buildNightlyArtifact` is called at `scripts/validity-gates.ts:202`, the release workflow includes a `nightly-gate` step with `--require-minimums` (`scripts/release.ts:171-182`), and a blocked gate exits nonzero (`scripts/validity-gates.ts:272`) which short-circuits the release (`scripts/release.ts:290-299`). The suspected "written and printed but never consulted" seam does not reproduce. What is missing is regression *comparison*: the artifact's `reportHash` is only recorded, never checked against a committed baseline, so only the harness's own absolute checks can block.

## Technical result

- 0 High, 1 Medium, 2 Low, 2 Info findings (see `findings-and-fixes.md`).
- Runtime: **not re-probed**. Source-only audit; the nightly gate was not executed (it is expensive and the batch rules forbid running the harness).

## Economic result

Not applicable: this lens is release gating, not farm economics. Operationally, a 365-day season is unaffected by the nightly gate; the gate protects engine invariants across seeds, not the agent's profit.

## Documents

- `stage-1-orientation.md` ... `stage-8-evidence-settlement.md` - one document per stage in the prompt's section 3.
- `findings-and-fixes.md` - severity-ranked findings.

## Design docs cited

`lat.md/validity.md#Nightly harness`; `lat.md/validity-evidence.md#Baselines`; `lat.md/validity.md#Publication gates`; root `README.md`.

## Source anchors

`src/farmbench/validity/nightly-harness.ts`, `src/farmbench/validity/evidence.ts`, `src/farmbench/validity/gates.ts`, `src/farmbench/validity/production-verifiers.ts`, `scripts/validity-gates.ts`, `scripts/release.ts`.
