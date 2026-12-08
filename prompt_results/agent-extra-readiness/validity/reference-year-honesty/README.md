# Reference-year honesty readiness audit

Lens: whether reference-year artifacts are recomputed from committed seeds (finalHash, outcome, NAV, profit, harvested-lot counts), checked for drift, and deliberately enforce no profitability floor.

## Overall verdict

**Partially functional -> Partially functional** (unchanged; re-verification confirmed every original finding and added one Low).

> **Enhancement pass:** 5 original findings re-verified: 5 confirmed, 0 corrected, 0 invalidated, 1 new (NEW-01, Low). The drift check still compares every numeric/hash field and there is still no profitability floor; the open gaps remain unvalidated artifact parsing, the self-attested V5 record, and the drift verdict not feeding publication.

- Technical result: the recomputation and drift check are real. `computeReferenceAttempts` is the single source of recomputed numbers (`scripts/reference-year-common.ts:21-59`) and is called by both generation (`scripts/reference-year.ts:24`) and checking (`scripts/check-reference-year.ts:116-119`). The suspected seam "only the `profitable` boolean is compared" was **not confirmed**: `check-reference-year.ts` compares `finalHash`, `profitable`, `outcome`, `openingNavCents`, `terminalNavCents`, `profitCents` and `harvestedCropLots` field by field (`scripts/check-reference-year.ts:186-229`). There is deliberately no profitability floor: `PUBLISHED_PROFITABILITY_FLOOR_CENTS` is 1 cent and only checks that the `profitable` flag agrees with the profit sign (`check-reference-year.ts:25-26`, `160-175`); all three committed seeds are unprofitable.
- The real gaps are (a) the committed artifact is parsed without validation, (b) V5 `ReferencePolicyEvidence` is self-attested and disconnected from the reference year, and (c) the drift verdict is a release-script step, not a validity gate or part of `farmbench publish`. The enhancement pass adds (d) partial mode trusting the artifact's own `years` as its run horizon (NEW-01).
- Economic result: **not re-probed** (fixed setup: seed 42, standard diversified farm, 365 days). Committed reference: −23,045,970 / −27,508,202 / −16,597,981 cents.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | `stage-1-orientation.md` | Fully functional |
| 2. Reference run | `stage-2-reference-run.md` | Fully functional |
| 3. Artifact read | `stage-3-artifact-read.md` | Partially functional |
| 4. Independent recompute | `stage-4-independent-recompute.md` | Fully functional |
| 5. Drift check | `stage-5-drift-check.md` | Fully functional |
| 6. Boolean-only probe | `stage-6-boolean-only-probe.md` | Fully functional |
| 7. Profitability-floor probe | `stage-7-profitability-floor-probe.md` | Fully functional |
| 8. Evidence and settlement | `stage-8-evidence-settlement.md` | Not verifiable |

Findings: `findings-and-fixes.md` (0 High, 3 Medium, 3 Low). Method: `verification.md`.

## Source map

- Generator: `scripts/reference-year.ts`
- Shared recompute/read: `scripts/reference-year-common.ts`
- Drift check: `scripts/check-reference-year.ts`
- Release wiring: `scripts/release.ts`, `scripts/validity-gates.ts`
- Gate type: `src/farmbench/validity/gates.ts#ReferencePolicyEvidence`
- Docs: `lat.md/validity-evidence.md`, `lat.md/validity.md`, `lat.md/scripts-and-tooling.md`
