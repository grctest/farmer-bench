# Findings and fixes — nightly-harness-gate

Severity-ranked. Every finding cites either a live-caller chain (with the caller) or a fixed-seed `--seed 1` / `--master-seed 1` probe result observed through the public tool surface. Line numbers refer to the audited tree.

---

## F1 — CRITICAL: the release workflow never runs the nightly gate

**Finding.** `scripts/release.ts#runReleaseWorkflow:44` iterates `RELEASE_COMMANDS:28` — nine steps ending in `smoke`. No step invokes `scripts/validity-gates.ts --nightly`. The sole validity-related step is `release-metadata` → `scripts/release-check.ts#runReleaseCheck:30`, which only checks that `package.json#scripts` contains the string `validity:gates` (`REQUIRED_SCRIPTS:15-25`, loop `:62`). Therefore a `blocked: true` nightly (exit 1) cannot stop a release.

**Evidence — live-caller chain:** `runReleaseWorkflow:64` → `RELEASE_COMMANDS:28` → `release-check.ts#runReleaseCheck:30` (metadata only) → `writeReleaseJson:121` → `dist/release.json#checks`. **--seed 1 probe:** `runReleaseWorkflow` with injected `execute` returned nine command names, `containsNightlyCommand: false`, `containsValidityGatesInvocation: false`, `workflowOk: true`; generated `dist/release.json#checks` lists only those nine names. Separately, the real `--nightly --master-seed 1` gate and the `--seed 1` season both completed without being consumed by this workflow.

**Fix.**
1. `scripts/release.ts#RELEASE_COMMANDS`: add `{ name: 'nightly-gate', command: ['bun', 'scripts/validity-gates.ts', '--nightly', '--master-seed', '<committed-master-seed>'] }` before result assembly at `:73`.
2. `scripts/release-check.ts#REQUIRED_SCRIPTS` / `runReleaseCheck`: require that `RELEASE_COMMANDS` contains a `--nightly` invocation, not merely a `validity:gates` script.
3. Add a test asserting `RELEASE_COMMANDS.some(c => c.command.includes('--nightly'))` and that `dist/release.json#checks` contains `nightly-gate`.

---

## F2 — HIGH: `buildNightlyArtifact` is dead code; no reviewable content-hashed artifact

**Finding.** `src/farmbench/validity/nightly-harness.ts#buildNightlyArtifact:357` (and `NightlyArtifact:349`) has zero call sites. `scripts/unused-exports-baseline.json:245` marks it as an accepted unused export. `scripts/validity-gates.ts#runNightly:131` emits a hand-built stdout object with no `reportHash` and no persisted path.

**Evidence — live-caller chain:** grep across `scripts/`, `src/`, `tests/` finds the definition only; the production caller `scripts/validity-gates.ts#runNightly:122` calls `runNightlyHarness` but never `buildNightlyArtifact`. **--seed 1 probe:** `buildNightlyArtifact('1', report)` produces `{ schemaVersion: 1, masterSeed: '1', reportHash: 'dcf912103e7dc62e619b13ebfc9c53934607636997aafd4e7aab14e08abd90a2', report }` — the helper works but is unreachable from any shipped command.

**Fix.** Call `buildNightlyArtifact(masterSeed, report)` in `scripts/validity-gates.ts#runNightly`, persist it (e.g. `dist/nightly-gate.json` via `Bun.write`, mirroring `release.ts#writeReleaseJson`), and emit `{ kind: 'nightly_gate', reportHash: artifact.reportHash, artifactPath, ...report }`. Remove the baseline entry at `scripts/unused-exports-baseline.json:245` and add a hash-stability test.

---

## F3 — HIGH: `requireMinimums` is never enabled, so small runs pass

**Finding.** `src/farmbench/validity/nightly-harness.ts#NightlyHarnessOptions.requireMinimums:82` is checked at `:320-322`, but the only `true` caller in the tree is a unit test (`tests/unit/validity/recompute.test.ts:181`). `scripts/validity-gates.ts#runNightly:122-127` never passes it, contradicting the comment at `nightly-harness.ts:78-81` ("the release nightly gate passes true").

**Evidence — --seed 1 probes:** `runNightlyHarness({ masterSeed: '1', examples: 4, driverSamples: 1 })` → `blocked: false`; identical call with `requireMinimums: true` → `blocked: true`; `examples: 0` or `driverSamples: 0` → `blocked: true`.

**Fix.** Pass `requireMinimums: true` from `scripts/validity-gates.ts#runNightly` (or invert the default to `true` with an explicit dev opt-out) and correct the stale comment. Add a CLI probe test that lowers counts and asserts exit 1.

---

## F4 — MEDIUM: the nightly report cannot reach V1–V9

**Finding.** `src/farmbench/validity/gates.ts#ValidityEvidence:148` contains only `v1`–`v9`; `evaluateValidityGates:182` and `validityReleaseReport:238` have no nightly input. `scripts/validity-gates.ts#runNightly` returns after printing and never calls `validityReleaseReport` (which is used only by `main:105`, `runSelfCheck:175`, and `runCollection:293`).

**Evidence — live-caller chain:** `runNightlyHarness:250` → `runNightly:147` (exit only) — terminal; `validityReleaseReport:238` → `evaluateValidityGates:182` → nine gates over V1–V9 evidence. No edge connects them.

**Fix.** Add `nightly?: { blocked: boolean; reportHash: string; seedSetHash: string }` to `ValidityEvidence`, evaluate it in `evaluateValidityGates` (fail closed when `blocked`), and have `runNightly` pass the artifact to `validityReleaseReport` before deciding its exit code.

---

## F5 — MEDIUM: emitted nightly JSON omits seed commitment and end-to-end failures

**Finding.** `scripts/validity-gates.ts#runNightly:131-144` hand-selects nine fields. The computed `BlockingReport.seedSetHash` (`nightly-harness.ts:344`), `endToEndFailures`, `driversSampled`, `horizonsSampled`, and `yearDriversIncluded` are dropped, so the reviewer cannot verify the sampled seed set or the real create/advance/score checks.

**Evidence — --seed 1 probe:** emitted keys are exactly `kind, masterSeed, examples, driverSampleCount, blocked, exampleFailures, metamorphicFailures, exploitViolations, driverSamples` (no `seedSetHash`); a direct `runNightlyHarness({ masterSeed: '1', examples: 8, driverSamples: 1 })` returned `seedSetHash: a36b71223d7ddf65a294810b572b55941c14638d57ca51c82a40ebe693a1faff`, proving the value exists.

**Fix.** Emit `...report` (plus `reportHash`) from `runNightly` and assert `seedSetHash` is present in a CLI test.

---

## F6 — MEDIUM: baseline regression gate is advisory to release

**Finding.** `lat.md/validity-evidence.md#Baselines` says `evaluateBaselineReleaseGate` blocks release, but its only callers are tests (`scoring-validity.test.ts:487,490`). Production uses `evaluateRecomputedBaselineReleaseGate` in `scripts/validity-gates.ts#runCollection:269`, gated behind an optional `--baseline` flag that no release command supplies. `runOperatorBaselines:31` and `compareBaselines:74` have no callers at all (`scripts/unused-exports-baseline.json:225-226`).

**Evidence — live-caller chain:** `runCollection:264` → `parseBaselineGateInput` → `evaluateRecomputedBaselineReleaseGate:269` (exit 1 on failure), reachable only from `main` when `--collect --baseline` is passed manually; `RELEASE_COMMANDS:28` contains neither flag.

**Fix.** Wire baseline evidence into `ValidityEvidence` (F4) and make the release path supply `--collect --baseline <committed-file>`, or give the two dead helpers real callers / remove them from the public surface.

---

## F7 — LOW: docs advertise helpers with no live callers

**Finding.** `lat.md/validity.md#Nightly harness` names `generateHarnessSeeds` and `runRandomizedExamples`; both are only used internally inside `nightly-harness.ts` and are listed as unused exports (`scripts/unused-exports-baseline.json:246-247`). The same applies to `buildNightlyArtifact` (F2), `runOperatorBaselines`, and `compareBaselines` (F6). Per prompt §4, each published helper without a live external caller is a defect.

**Evidence — live-caller chain:** grep over `scripts/`, `src/`, `tests/` shows no external call sites; `scripts/unused-exports-baseline.json:225-226,245-247` is the codebase's own confirmation.

**Fix.** Either remove these from the public surface (`src/farmbench/public/ops-validity.ts` / `validity.ts` barrels) or give them genuine callers in the nightly artifact/evidence path (F2/F4/F6) so the documentation becomes truthful.
