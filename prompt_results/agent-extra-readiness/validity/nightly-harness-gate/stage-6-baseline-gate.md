# Stage 6 — Baseline gate

**Intent.** `lat.md/validity-evidence.md#Baselines`: `evaluateBaselineReleaseGate` "blocks release on regression"; supplied evidence is parsed by `parseBaselineGateInput` and independently recomputed by `evaluateRecomputedBaselineReleaseGate` (`:11`). `lat.md/validity.md#Publication gates`: `evaluateValidityGates` consumes `ValidityEvidence` and `validityReleaseReport` decides publication.

**Live-caller traces.**
- `scripts/validity-gates.ts#runCollection:264-269` → `parseBaselineGateInput` → `evaluateRecomputedBaselineReleaseGate` — **only** when `--baseline <file>` is supplied (`USAGE:38-47`); `runCollection` exits 1 on a failing baseline (`:~300`). `scripts/release.ts#RELEASE_COMMANDS` never invokes `--collect` or `--baseline`.
- `evaluateBaselineReleaseGate` (`baselines.ts:169`) has **no production caller**; only `tests/unit/validity/scoring-validity.test.ts:487,490`.
- `runOperatorBaselines` (`baselines.ts:31`) and `compareBaselines` (`baselines.ts:74`) have **no callers at all** and are listed in `scripts/unused-exports-baseline.json:225-226`.
- `src/farmbench/validity/gates.ts#ValidityEvidence:148` has only `v1`–`v9` optional fields — **no nightly or baseline section**. `evaluateValidityGates:182` therefore cannot see a nightly report; `validityReleaseReport:238` calls it and returns `publishable` from those nine gates only.

**What works.** The recomputed baseline gate is real and fails closed when `--baseline` is explicitly passed; V1–V9 itself is evidence-driven and fail-closed for missing sections.

**What is broken.** The nightly blocking report stays entirely outside V1–V9 and outside the baseline gate. A `blocked: true` nightly cannot change `publishable`. The baseline release gate is also advisory to the actual release path because no release command supplies `--baseline`.

**Fix.** Add `nightly?: { blocked: boolean; reportHash: string; seedSetHash: string }` (and optionally `baseline?: ...`) to `ValidityEvidence`, evaluate them in `evaluateValidityGates` (a new V10 or folded into V4/V6) with `pass: false` when `blocked`, and have `scripts/validity-gates.ts#runNightly` feed `buildNightlyArtifact` output into `validityReleaseReport` before deciding its exit code. Give `runOperatorBaselines`/`compareBaselines` a real caller or remove them from the public surface.
