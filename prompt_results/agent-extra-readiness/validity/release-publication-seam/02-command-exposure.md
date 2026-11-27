# Stage 2 — Command exposure

Are the release commands registered and routed from a `--seed 1` run?

**What works [S/R].** `scripts/release.ts#RELEASE_COMMANDS:30-55` is exported and `#runReleaseWorkflow:58-99` iterates it in fixed order, stopping at the first non-zero exit (`:79-87`) and writing `dist/release.json` with per-step `name`/`exitCode` (`:117-148`). The `validity-gates` entry at `:37-48` includes `--self-check --baseline committed`, so a validity step is genuinely invoked — not merely a metadata check for a script name. `scripts/validity-gates.ts#main:78-84` routes `--self-check` to `runSelfCheck` and returns its `pass` as the exit code. Runtime smoke probe confirmed `bun run farmbench smoke --seed 1` works.

**What is broken [S/R].** There is no season-report step in `RELEASE_COMMANDS` and no `--nightly` step. `dist/release.json` checks list records only names + exit codes, so an operator cannot see *which* gates failed from the release artifact. Runtime probe: `bun run validity:gates -- --self-check --baseline committed` → exit 1 with `release.publishable:false` and missing V1,V2,V3,V4,V5,V8; therefore `runReleaseWorkflow` always stops at `validity-gates` and never reaches golden/cli-help/smoke.

**Fix.** Replace the self-check step with a `--collect` invocation backed by real evidence, add a report-publication step after it, and store gate-level results (ids, evidence strings) in `dist/release.json`.
