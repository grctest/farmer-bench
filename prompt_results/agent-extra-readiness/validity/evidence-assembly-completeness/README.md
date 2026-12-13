# Evidence-assembly-completeness farmer - audit index

Lens: an evidence bundle is complete only when every section is present and release paths honor that completeness.

## Overall verdict

**Conditional pass.** Assembly omits absent sections rather than defaulting them, absent sections evaluate to failing `missing()` gate results, and the `publish` path calls `validityEvidenceComplete` and refuses to publish an incomplete bundle (`src/farmbench/validity/publish-gate.ts:68-73`). The weaknesses are in the collection seam: `--base` evidence can supply V7 dominance (which has no production verifier) instead of the live sweep, and `--base` cannot carry V11/V12 at all, so disclosure evidence can never enter the collected artifact.

## Technical result

- 0 High, 2 Medium, 2 Low, 2 Info findings (see `findings-and-fixes.md`).
- Runtime: **not re-probed**. Source-only audit; `--collect` was not executed.

## Economic result

Not applicable: this lens is evidence completeness, not farm economics. The 365-day season matters only as the source of attempt archives and result records; no economic rule changes.

## Documents

- `stage-1-orientation.md` ... `stage-8-evidence-settlement.md`.
- `findings-and-fixes.md`.

## Design docs cited

`lat.md/validity-evidence.md#Automated evidence assembly`; `lat.md/validity.md#Publication gates`; `lat.md/validity-evidence.md#Baselines`; root `README.md`.

## Source anchors

`src/farmbench/validity/evidence.ts`, `src/farmbench/validity/gates.ts`, `src/farmbench/validity/publish-gate.ts`, `scripts/validity-gates.ts`, `scripts/release.ts`.
