# Stage 7 — Publication attempt

## Question

Try to publish with a missing verifier through the public tool surface; is the artifact actually withheld?

## Probe performed

1. Built a complete `ValidityEvidence` through `buildValidityEvidence` using a `--seed 1` persona context, with V1 `committedSeedSetHash` and V3 `rootHash` set to strings invented for this audit and no verifier object anywhere.
2. Invoked the public CLI: `bun run validity:gates /var/tmp/opencode/evidence.json`.
3. Observed **exit 0** and `{"publishable": true}` with `V1:true`, `V3:true`.

A second probe invoked `bun run scripts/release.ts` (the documented release workflow). It executed `release-metadata`, `security`, then stopped at `types` on an unrelated `exactOptionalPropertyTypes` error in `src/farmbench/engine/market-system.ts:299`. Crucially, V1–V9 is not among the steps in either case, and `dist/release.json` was written even though the workflow returned nonzero (release.ts:80,125-130).

## What works

- The `validity:gates` CLI is a genuine public surface with deterministic exit semantics for *missing sections*: with incomplete evidence (`--collect`), it exits 1, and with complete evidence it exits 0 (`scripts/validity-gates.ts:82-113`).
- `bun run farmbench --help` exposes `leaderboard`, `season`, `archive-run`, `verify-run`, `verify-bundle`, `report`, etc. — the surrounding publication-adjacent machinery is reachable and functional.

## What is broken or missing for an AI agent

- **Publication is not withheld.** With an invented seed commitment and archive root and zero independent verification, the gate CLI returned success. There is no downstream step that recomputes or contests that decision.
- **There is no publish command.** The CLI help has no `publish`; `scripts/release.ts` is explicitly a dry run and writes `dist/release.json` with `dryRun: true`. An agent cannot attempt a real publication through the public surface, so the question "is the artifact withheld?" has no affirmative or negative observable answer — the gate is cosmetic.
- **`release-check.ts` creates a false impression of coverage.** It requires the string `validity:gates` in `package.json:scripts` (`scripts/release-check.ts:24`) but never executes it; probe confirmed the workflow command list has no validity step and `release-check.ts` passes independently.
- **Even a failing workflow emits a release artifact.** `runReleaseWorkflow` calls `writeReleaseJson` unconditionally after the loop (release.ts:70-81); the `ok:false` result is recorded in `dist/release.json` but nothing consumes it as a publication blocker.

## Fix

1. Add a real publish command that calls `validityReleaseReport` with freshly constructed verifiers and refuses to write any published artifact when `publishable !== true` or either verifier result is `null`.
2. Add a `validity-gates` step to `RELEASE_COMMANDS` before `golden`/`smoke`, and only write `dist/release.json` when all steps — including the gate — pass.
3. Make `--collect` refuse to emit a publishable report unless V1/V3 verifier results were produced during that run, not supplied as flags.

## Evidence citations

`scripts/validity-gates.ts#main:82-113`, `#runCollection:218-310`; `scripts/release.ts#RELEASE_COMMANDS:28-41`, `#runReleaseWorkflow:44-82`, `#writeReleaseJson:100-131`; `scripts/release-check.ts:15-27`; `src/farmbench/validity/gates.ts#validityReleaseReport:238-246`; probes `cli-gates.out` (exit 0, `publishable:true`), `release.out`, `probe.out` (`releaseWorkflowCommands`, `releaseWorkflowIncludesValidityGates`), and `farmbench --help` output.
