# Stage 1 - Orientation

Question: does the agent see the command surface and the publication preconditions?

## What works

The CLI help lists `publish` as "Refuse to publish unless a fresh, fully verified report is publishable" (`src/farmbench/cli.ts:46`, `:66`), and `season evidence` is documented with `--dominance-seeds` (`src/farmbench/season/cli.ts:114-117`). The design docs describe the release sequence and the validity gate collection (`lat.md/scripts-and-tooling.md:55`), and the reports doc states that leaderboards and reports rank only rankable manifests and carry validity evidence (`lat.md/season-workflows.md:51-57`).

## What is broken

The command surface does not tell the agent that the *season report write* is not itself gated: `writeSeasonReport` accepts an optional release report and the season CLI always passes `undefined` (`src/farmbench/season/cli.ts:313`). An agent reading the help would reasonably infer that finishing a season implies a validity check; in fact the only gated path is the separate `publish`/`validity` command over an externally supplied evidence file (`src/farmbench/cli.ts:273-292`).

The report schema supports a `validity` field (`src/farmbench/season/reports.ts:368`), but nothing in the help or docs says how a season report acquires it.

## Fix

Document the two paths explicitly in `farmbench --help` and `lat.md/season-workflows.md#Reports`: season write is ungated; publication requires `validity:gates --collect` then `publish --evidence`. Better, make the season write refuse to emit a report without a validity section (see stage 5).

Runtime: not re-probed.
