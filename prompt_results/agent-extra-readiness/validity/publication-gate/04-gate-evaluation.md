# Stage 4 — Gate evaluation

Every V1–V9 gate id must be exercised on publication.

## What works

`evaluateValidityGates` (`gates.ts:190-247`) emits exactly V1…V9 plus V10 when ranking evidence is present; `missing()` (`:533-535`) marks absent sections as failing. `[runtime-probed]` empty evidence → 9 results, all failing; flat evidence → all ten evaluated. `validityReleaseReport` (`:253-262`) sets `publishable` only when every result passes.

## What is broken or missing for an AI agent

The release workflow calls `validity:gates -- --self-check` (`scripts/release.ts:101-113`). `runSelfCheck` (`scripts/validity-gates.ts:242-328`) computes a `release` object but its `pass` bit is `harnessPass && verifiersSatisfied && baselineGate?.pass ?? true` (`:327`) — `release.publishable` is **not** part of it. This contradicts `lat.md/remediation-state.md#Publication and validity`, which claims it is included.

## How to fix it

Add `release.publishable` to `runSelfCheck.pass` (or add a separate full-gate step to `RELEASE_COMMANDS`) so `runReleaseWorkflow` cannot proceed with a non-publishable gate report; update the stale doc sentence.

## Evidence

[source-verified] `release.ts:94-119`; `validity-gates.ts:312-328`; doc claim at `lat.md/remediation-state.md`. [runtime-probed] gate evaluation probes.
