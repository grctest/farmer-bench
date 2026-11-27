# Audit index — reference-year-honesty farmer (validity/03)

**Verdict: PARTIAL.** The drift check genuinely recomputes finalHash, outcome, profitable, opening/terminal NAV, profit and harvested-lot counts from committed seeds and fails on numeric drift; it deliberately imposes no profitability floor. But the verdict is console-only — it is not a gating status consumed by `validity-gates.ts` or `release.ts` — and `readReferenceArtifact` performs no schema validation.

**Lens.** Whether reference-year artifacts are honestly recomputed and checked, with no profitability floor — not general profitability.

**Method.** Non-test `lat.md` docs + `README.md` read first; source chains traced. A runtime attempt `node scripts/check-reference-year.ts` failed with `ERR_UNSUPPORTED_ESM_URL_SCHEME` for `bun:` specifiers (bun is not installed); **no check-reference-year result is claimed as run**. All findings are source-verified unless labelled otherwise.

## Documents

| Stage | File | Outcome |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Pass — fields identified |
| 2. Reference run | [stage-2-reference-run.md](stage-2-reference-run.md) | Pass source-verified; probe blocked |
| 3. Artifact read | [stage-3-artifact-read.md](stage-3-artifact-read.md) | Fail — raw parse/cast, no validation |
| 4. Independent recompute | [stage-4-independent-recompute.md](stage-4-independent-recompute.md) | Pass source-verified |
| 5. Drift check | [stage-5-drift-check.md](stage-5-drift-check.md) | Pass — numeric fields compared |
| 6. Boolean-only probe | [stage-6-boolean-only-probe.md](stage-6-boolean-only-probe.md) | Pass — suspicion false; probe blocked |
| 7. Profitability floor | [stage-7-profitability-floor-probe.md](stage-7-profitability-floor-probe.md) | Pass — no floor, flag consistency enforced |
| 8. Evidence/settlement | [stage-8-evidence-and-settlement.md](stage-8-evidence-and-settlement.md) | Fail — console-only, not release-gating |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | 5 findings |

## Key anchors

`lat.md/validity-evidence.md#Baselines`, `lat.md/validity.md#Publication gates`, `lat.md/scripts-and-tooling.md#Calibration and release`; `scripts/reference-year-common.ts:22` `computeReferenceAttempts`, `:62` `readReferenceArtifact`; `scripts/check-reference-year.ts:21` `PUBLISHED_PROFITABILITY_FLOOR_CENTS`, `:83-95` numeric comparisons; `src/farmbench/validity/gates.ts:113` `ReferencePolicyEvidence`; `scripts/release.ts:30` `RELEASE_COMMANDS`.
