# Stage 1 — Orientation

**Intent (design docs).** `lat.md/validity.md#Nightly harness` says a seeded nightly harness generates seeds via `generateHarnessSeeds`, runs `NIGHTLY_EXAMPLE_COUNT` examples, and that `buildNightlyArtifact` "emits a reviewable artifact instead of a pass/fail bit"; `runRandomizedExamples` and `NIGHTLY_DRIVER_SAMPLES` add coverage. `lat.md/validity.md#Publication gates` says `evaluateValidityGates` evaluates `ValidityEvidence` and `validityReleaseReport` turns results into a publish/no-publish decision. `lat.md/validity-evidence.md#Baselines` says `evaluateBaselineReleaseGate` "blocks release on regression". `lat.md/scripts-and-tooling.md` names `scripts/validity-gates.ts` and `scripts/release.ts#runReleaseWorkflow`.

**What the agent can see.** The root `README.md` documents `bun run validity:gates` and `bun run release`, but does not document `--nightly` or any nightly artifact path. `lat.md/validity.md` is the only doc that describes the gate, and it overstates it: it advertises an artifact that is never built (stage 5), evidence that never reaches V1–V9 (stage 6), and a release block that is never wired (stage 7).

**Live-caller / probe evidence.**
- `scripts/validity-gates.ts:38` publishes `--nightly` in `USAGE`; `scripts/validity-gates.ts:76` routes it. No other script references `--nightly` (`grep -rn -- '--nightly' scripts src` finds only this file).
- `scripts/release-check.ts:24` requires the `validity:gates` script to exist; that is the only validity-related orientation a release operator gets.

**What works.** The docs name real symbols: `runNightlyHarness` (`src/farmbench/validity/nightly-harness.ts:250`), `evaluateValidityGates` (`gates.ts:182`), `runReleaseWorkflow` (`scripts/release.ts:44`) all exist and are reachable through the public CLI/tool surface.

**What is broken for an agent.** Orientation is misleading: the documented guarantees (reviewable artifact, blocking report at publication, baseline regression block) are not true in the shipped code. An agent or release operator following these docs will believe a nightly gate protects the release when it does not.

**Fix.** Change `lat.md/validity.md#Nightly harness` and `#Publication gates` to state the current wiring until the gates are connected, or implement the wiring in stages 5–7 so the prose becomes accurate. Add `--nightly` and the artifact path to root `README.md#Development`.
