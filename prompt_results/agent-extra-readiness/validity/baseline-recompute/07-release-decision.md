# Stage 7 — Release decision

Trace the recomputed-baseline release gate and confirm a mismatch blocks release.

**What works [S].** `scripts/validity-gates.ts#runCollection:336-353` and `#runSelfCheck:222-243` both call `evaluateRecomputedBaselineReleaseGate`; `runCollection:393` returns exit 1 when `baselineGate.pass` is false, and `runSelfCheck:238-242` folds `baselineGate.pass` into `pass`, with `main:83` returning exit 1. So a mismatch is a blocking status, not a notice. `validityReleaseReport` (`:373`) is evaluated independently and its `missing` gate ids are exposed.

**What is broken [S/R].** The actual release step is `scripts/release.ts#RELEASE_COMMANDS:37-48`: `validity:gates -- --self-check --baseline committed`. Runtime probes: that command exits **1** (stale sentinel); plain `--self-check` also exits **1** because `runSelfCheck:209-213` calls `collectAutomatedValidityEvidence()` with no base, so V1–V5 and V8 are always missing and `release.publishable` is always false. `harnessPass` is `true`, but `pass` is `false` regardless. Consequently `runReleaseWorkflow:79-87` always stops at `validity-gates` and `dist/release.json` records a nonzero exit for that step. There is no clean release path in the current tree, baseline or no baseline.

**Fix.** Give `--self-check` a supplied evidence base so V1–V5/V8 can be satisfied, or change `RELEASE_COMMANDS` to a `--collect` invocation with real archive/calibration evidence and a freshly emitted baseline file; make `runSelfCheck.pass` not depend on `release.publishable` when the mode is explicitly a harness self-check, and regenerate `COMMITTED_BASELINE_GATE_INPUT`.
