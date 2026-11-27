# Stage 6 — Baseline gate

Is baseline regression evidence evaluated and does it feed the V1–V9 decision via `evaluateValidityGates`?

**What works [S/R].** Baseline regression is evaluated separately by `src/farmbench/validity/baselines.ts#evaluateRecomputedBaselineReleaseGate` via `scripts/validity-gates.ts#runSelfCheck:222-224` / `#runCollection:339-346`; runtime probes show it reports concrete mismatches and fails the command. `scripts/validity-gates.ts#runCollection:373-375` calls `validityReleaseReport` and computes `publishable` from gate results.

**What is broken [S].** The nightly `BlockingReport.blocked` is never an input to `src/farmbench/validity/gates.ts#evaluateValidityGates:188-244`. `ValidityEvidence:151-166` has sections v1–v10 but no nightly field; there is no `ValidityVerifiers` hook (`gates.ts:93-100`) for a nightly report. `runNightly:145-176` and `runCollection:292-395` are separate branches of `main` (`scripts/validity-gates.ts:78-90`) and never exchange data. So a nightly regression is outside V1–V9 entirely. The baseline gate is likewise folded into the command exit code, not into `release.results`.

**Fix.** Add a `nightly?: { blocked: boolean; seedSetHash: string; failures: readonly string[] }` section to `ValidityEvidence` and a gate (e.g. V11) that fails closed on `blocked` or missing evidence; merge `baselineGate.pass` into `publishable`.
