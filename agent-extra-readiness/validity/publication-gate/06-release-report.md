# Stage 6 — Release report

## Question

Trace the aggregate release report; is publication denied when any required verifier is absent?

## What works

- `src/farmbench/validity/gates.ts#validityReleaseReport:238-246` computes `publishable: results.every(r => r.pass)` over all nine results, with `results` in stable order. When any section is missing, `publishable` is `false`: the self-check probe reported `release.publishable: false` with V1–V5 and V8 failing as 'required evidence was not supplied', and `--collect` exited 1.
- The report is consumed by `src/farmbench/validity/evidence.ts#validityEvidenceComplete:80-83` and `#missingEvidenceSections:86-92`, and printed by `scripts/validity-gates.ts:105-107,293-309` with a nonzero exit on `!publishable`.

## What is broken or missing for an AI agent

- **Verifier absence never reaches the report.** Because `validityReleaseReport` evaluates with `verifiers = {}` (`gates.ts:241`), a missing verifier is not a failing condition. The probe supplied fabricated V1/V3 values and got `publishable: true`; `every(r => r.pass)` was satisfied.
- **The self-check's own pass bit ignores the release report.** `scripts/validity-gates.ts#runSelfCheck:150-194` computes `const release = validityReleaseReport(evidence)` at line 175, then defines `pass` at lines 186–193 as `metamorphic.pass && exploits.marginHeld && frontierExploits.marginHeld && !dominance.obviousRiskFreeDominant && capabilities.pass && performance.pass`. `release.publishable` is **not** included. Probe: self-check `pass: true` with `release.publishable: false`, exit code 0. An agent reading only the exit code concludes the release is healthy.
- **The release workflow never reads the release report.** `scripts/release.ts#RELEASE_COMMANDS:28-41` contains `release-metadata, security, types, lint, architecture, catalog, golden, cli-help, smoke` — no `validity:gates` step. Probe: `releaseWorkflowIncludesValidityGates: false`. `runReleaseWorkflow:44-82` writes `dist/release.json` from those steps only; the V1–V9 report is not an input.
- **The release check only asserts a script name exists.** `scripts/release-check.ts#REQUIRED_SCRIPTS:15-27` includes `'validity:gates'` (line 24), but the loop at lines 61–66 checks `typeof scripts[script] === 'string'`. It never runs the gates or inspects their output.
- **No publish action exists to deny.** `farmbench --help` has no publish command; `scripts/release.ts:1,130` describes itself as a dry run ('nothing published'). There is no artifact withholding path for the report to influence.

## Fix

1. Include `release.publishable` in `runSelfCheck().pass` (`scripts/validity-gates.ts:186-193`) so the CLI exit code reflects publication readiness.
2. Add a `validity-gates` step to `RELEASE_COMMANDS` that runs `bun run validity:gates -- --collect ...` and breaks the workflow on nonzero; include its report (and which verifiers were supplied) in `dist/release.json`.
3. Change `runReleaseCheck` to actually evaluate the gate report, or remove `'validity:gates'` from `REQUIRED_SCRIPTS` so the check does not imply it was run.
4. Define a real publish endpoint that refuses to emit an artifact unless a fresh `ValidityReleaseReport` has `publishable: true` with both independent verifiers recorded.

## Evidence citations

`src/farmbench/validity/gates.ts#validityReleaseReport:238-246`; `src/farmbench/validity/evidence.ts:80-92`; `scripts/validity-gates.ts:150-194`, `:105-107`, `:293-309`; `scripts/release.ts#RELEASE_COMMANDS:28-41`, `#runReleaseWorkflow:44-82`, `:130`; `scripts/release-check.ts:15-27,61-66`; probes `selfcheck.out`, `release.out`, `probe.out` (`releaseWorkflowCommands`, `releaseWorkflowIncludesValidityGates`).
