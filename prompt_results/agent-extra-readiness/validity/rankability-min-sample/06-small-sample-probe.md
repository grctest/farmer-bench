# Stage 6 - Small-sample probe

## Probe

Publish with fewer than five ranked runs and check whether the result is
blocked or only annotated.

## Results by entry point (source-verified)

| Entry point | Result |
|---|---|
| `buildLeaderboard(records)` | annotated `smallSample: true`, not blocked (results.ts:1193-1197) |
| `buildLeaderboard(records, {publication:true})` | throws `RangeError` "Cannot publish a leaderboard with fewer than 5 ranked attempts per model" (1137-1144) |
| `buildSeasonLeaderboard(manifests)` | annotated only unless `publication` is passed |
| `season` CLI leaderboard | passes `publication: true` unless `--allow-small-sample` (season/cli.ts:289) |
| V10 gate | always fails `isSmallRankedSample(<5)` (gates.ts:607-617) |
| `farmbench publish` | always adds V10; with no board/v10 evidence the count is 0 and publication is refused (publish-gate.ts:151-162) |

## Verdict

The brief's suspected seam - "below five ranked runs is annotated
smallSample, not blocked" - is **true for the raw helper** and **false for the
CLI and gate paths**. The escape hatch `--allow-small-sample` is explicit and
prints a warning per `lat.md/cli-commands.md#Leaderboard and reports`.

## Residual

A caller that uses `buildLeaderboard` directly (it is exported on the public
runner barrel) gets an annotated-but-ranked board with no `ranked: false`
marker.
