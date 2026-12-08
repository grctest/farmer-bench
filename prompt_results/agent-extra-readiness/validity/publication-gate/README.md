# Publication gate (V1-V9) readiness audit

Lens: whether the V1-V9 validity gates actually gate publication end-to-end, or are advisory/cosmetic.

## Overall verdict

**Partially functional.**

- Technical result: the gate evaluator is real and fail-closed. `evaluateValidityGates` iterates V1-V9 plus the always-on V13 (and conditional V10-V12), and missing verifier functions make V1, V3, V9 and V13 fail instead of pass (`src/farmbench/validity/gates.ts:439-553`, `653-743`, `788-822`, `929-953`, `955-989`). The suspected seam "`validityReleaseReport` evaluates without verifiers" was **not confirmed** for the library: `validityReleaseReport` requires a `ValidityVerifiers` argument and `evaluatePublicationGate` passes real production verifiers (`src/farmbench/validity/gates.ts:559-568`, `src/farmbench/validity/publish-gate.ts:63-66`).
- Economic result: **not re-probed** in this audit (fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days). The committed reference year is unprofitable for all three seeds (−23,045,970 / −27,508,202 / −16,597,981 cents), so the one-crop-year policy is not a profit guarantee. Publication gating is about evidence, not profit.

The remaining problem is **wiring**: the release workflow's publish step does not supply the operator seed, archive directories or a ranked board, so V1/V3/V10 cannot be satisfied in a clean environment even though the verifiers exist (see F-01-01, F-01-02).

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | `stage-1-orientation.md` | Fully functional |
| 2. Evidence assembly | `stage-2-evidence-assembly.md` | Partially functional |
| 3. Verifier wiring | `stage-3-verifier-wiring.md` | Partially functional |
| 4. Gate evaluation | `stage-4-gate-evaluation.md` | Fully functional |
| 5. Fail-closed probe | `stage-5-fail-closed-probe.md` | Fully functional |
| 6. Release report | `stage-6-release-report.md` | Fully functional |
| 7. Publication attempt | `stage-7-publication-attempt.md` | Partially functional |
| 8. Evidence and settlement | `stage-8-evidence-settlement.md` | Not verifiable |

Findings: `findings-and-fixes.md` (1 High, 3 Medium, 3 Low; the earlier README count of 2 Medium/4 Low was corrected against the file's own summary). Evidence and method: `verification.md`.

## Enhancement pass

Re-verified against current source (no runtime re-probe). Counts: 7 confirmed,
0 corrected, 0 invalidated, 1 new. Verdict:
`Partially functional -> Partially functional` (unchanged). New: an unmatched
declared portable seal is advisory and cannot deny publication (NEW-01, Low).

## Source map

- Gate contract: `src/farmbench/validity/gates.ts`
- Publication entry point: `src/farmbench/validity/publish-gate.ts`, `src/farmbench/cli.ts:273-307`
- Verifier construction: `src/farmbench/validity/production-verifiers.ts`
- Release orchestration: `scripts/release.ts`, `scripts/validity-gates.ts`
- Design docs: `lat.md/validity.md`, `lat.md/validity-evidence.md`, `lat.md/design-decisions.md`
