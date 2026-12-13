# Stage 2 - Command exposure

Question: are the release commands registered and routed from a `--seed 1` run?

## What works

`RELEASE_COMMANDS` (`scripts/release.ts:118-191`) is an ordered list: release-metadata, security, types, lint, helper-callers, architecture, catalog, calibration-report, `validity:gates --collect`, `farmbench publish --evidence`, nightly gate, reference-check, golden, cli-help, smoke (`--seed 1`). `runReleaseWorkflow` (`scripts/release.ts:193`) iterates it and short-circuits on the first non-zero exit (`release.ts:290-299`), then requires the collected evidence to say `publishable === true` (`release.ts:308-312`). It is reachable: `package.json:45` maps `release` to `bun run scripts/release.ts`, and `main` calls `runReleaseWorkflow` (`scripts/release.ts:561`).

The `publish` command is routed in `src/farmbench/cli.ts:273-292` to `evaluatePublicationGate` (`src/farmbench/validity/publish-gate.ts:47`).

## What is broken

Nothing in this stage: the release chain is exposed and routed. Note that it is a dry run that publishes nothing (`release.ts:315`, documented in `lat.md/scripts-and-tooling.md:55`), and the `validity:gates --collect` step depends on operator-supplied external evidence (`--base`) for V1-V5/V8, so a fixed-seed run alone does not produce a passing evidence file.

Runtime: not re-probed.
