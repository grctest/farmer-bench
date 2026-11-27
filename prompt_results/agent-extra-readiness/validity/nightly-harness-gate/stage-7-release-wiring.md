# Stage 7 — Release wiring

**Intent.** Prompt §4: does `scripts/release.ts#runReleaseWorkflow` actually run the nightly gate, or only check that a script named `validity:gates` exists?

**Live-caller chain.** `scripts/release.ts#runReleaseWorkflow:44` iterates `RELEASE_COMMANDS:28`:
`release-metadata` → `bun scripts/release-check.ts`; `security`; `types`; `lint`; `architecture`; `catalog`; `golden`; `cli-help`; `smoke`.
There is no `validity-gates` command and no `--nightly` command. `scripts/release-check.ts#runReleaseCheck:30` merely verifies that `package.json#scripts` contains `validity:gates` (`REQUIRED_SCRIPTS:15-25`, loop at `:62`); it never executes it. `runReleaseWorkflow` writes `dist/release.json` from `result.results` (`scripts/release.ts:121`).

**--seed 1 probe (real output).** Calling `runReleaseWorkflow` with an injected `execute: async () => 0` returned `releaseCommandNames` = the nine names above, `containsNightlyCommand: false`, `containsValidityGatesInvocation: false`, `workflowOk: true`. The generated `dist/release.json#checks` contains exactly those nine `{ name, exitCode: 0 }` entries; no nightly-gate entry exists. (The `--seed 1` season and `--nightly --master-seed 1` gate were run independently in stages 2/8; neither result was consulted by this workflow.)

**What works.** The release dry-run is a real ordered command runner with fail-fast semantics and a machine-readable `dist/release.json`; `smoke --seed 1` exercises the phase clock.

**What is broken.** A blocking nightly report is invisible to the release decision. Everything validity-related is a metadata existence check. Even a hard `blocked: true` with exit 1 from `validity-gates.ts --nightly` cannot stop `runReleaseWorkflow`, because it is never called.

**Fix.** Add to `RELEASE_COMMANDS`, before the final result is computed:
`{ name: 'nightly-gate', command: ['bun', 'scripts/validity-gates.ts', '--nightly', '--master-seed', '<committed-seed>'] }`.
Harden `scripts/release-check.ts` to require that entry (not just the npm script), and add a test asserting `RELEASE_COMMANDS.some(c => c.command.includes('--nightly'))` and that `dist/release.json#checks` includes `nightly-gate`.
