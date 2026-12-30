# 05 — Report write

## Question

Does writing the report record the gates and evidence, or just emit prose?

## What works (source-verified)

- `writeSeasonReport`
  ([src/farmbench/season/reports.ts:628](/workspace/farmer-bench/src/farmbench/season/reports.ts:628))
  fails closed for JS callers when `options.attempts` is missing, validates
  replacement chains, refuses a report whose stored validity or supplied
  `release` is non-publishable (`assertPublishableValidity`, message
  `Cannot write a non-publishable season report: <ids>`), checks that stored
  and release validity cover the same gate ids, re-checks catalog provenance,
  calls `assertPublicArtifactDisclosesNoSeed`, and writes atomically.
- Its live caller is `runSeasonCli`
  ([src/farmbench/season/cli.ts:373](/workspace/farmer-bench/src/farmbench/season/cli.ts:373)).

## Probe result (seed 1)

`probes/probe-report-seam.seed1.out` (writer section):

- `non-publishable` → threw `Cannot write a non-publishable season report: V7`.
- `no-validity` → wrote the file (no gate evidence to check).
- `publishable` → wrote the file.

## What is broken or missing

- **The live caller never exercises the writer's gate.** `runSeasonCli` calls
  `writeSeasonReport(reportPath, report, undefined, { attempts })`
  ([src/farmbench/season/cli.ts:373](/workspace/farmer-bench/src/farmbench/season/cli.ts:373)),
  and `buildSeasonReport` is not passed a `validity` option
  ([src/farmbench/season/cli.ts:343](/workspace/farmer-bench/src/farmbench/season/cli.ts:343)).
  So `report.validity` and `release` are both `undefined` on the live path and
  `writeSeasonReport`'s `assertPublishableValidity` branch is dead there.
- **The written report does not record gates or evidence.** Instead the CLI
  writes a sibling `validity.json` next to `report.json`
  (`season/cli.ts:375-379`) and blocks the leaderboard write when
  `!release.publishable` (`season/cli.ts:382`). An operator or agent reading
  only `report.json` sees no gate ids, no failing gate, and no dominance seed
  count.
- **`--allow-small-sample` skips the gate entirely** (`season/cli.ts:296`):
  with that flag `release` stays `undefined`, the report is built without
  `publication: true`, and `writeLeaderboardStrict` is still called
  (`season/cli.ts:395`). The documented "keep the annotated small-sample board"
  option actually writes a leaderboard with no validity check at all.

## Fixes

- Pass the computed `release` (or `report.validity`) into `writeSeasonReport`
  and `buildSeasonReport` so `report.json` carries the gate decision; keep the
  separate `validity.json` only as a convenience copy.
- Make `--allow-small-sample` visibly annotate the board as unverified and
  refuse `writeLeaderboardStrict` unless an explicit operator override flag is
  also present.

## Status

- Evidence class: `source-verified` + `runtime-probed` (module probe)
- Outcome: the writer can gate, but the live path never passes it a validity
  report; the report artifact itself only carries prose/totals, not gates

