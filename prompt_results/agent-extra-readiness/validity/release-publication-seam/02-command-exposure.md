# Stage 2 - Command exposure

## Are the release commands registered and routed?

**Yes (source-verified).**

- `RELEASE_COMMANDS` (scripts/release.ts:120-190) is a data table
  `{name, command}`; `runReleaseWorkflow` iterates it and `Bun.spawn`s each
  command (release.ts:230-239).
- The commands are package scripts / local files:
  `scripts/release-check.ts`, `scripts/check-security.ts`, `bun run types`,
  `bun run lint`, `scripts/check-helper-callers.ts`, `bun run arch`,
  `bun run catalog`, `bun run calibration:report`, `bun run validity:gates`,
  `bun run farmbench publish`, `bun run reference:check`, `bun test
  tests/golden`, `farmbench --help`, `farmbench smoke --seed 1`.
- The public CLI routes `publish`/`validity` in `runCli` (cli.ts:275), and the
  season/report surfaces in `season/cli.ts`.

## From a fixed-seed run

`farmbench smoke --seed 1` is the only seed-addressed step in the table and it
is a smoke check, not a benchmark run. A real `--seed 1` season enters only
through the externally-supplied evidence file (`dist/validity-evidence-input.json`)
or the operator's season directory; `RELEASE_COMMANDS` itself does not run a
365-day season.
