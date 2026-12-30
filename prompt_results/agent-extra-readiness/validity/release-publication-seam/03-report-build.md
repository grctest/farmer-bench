# 03 — Report build

## Question

Trace building the season leaderboard; does it consume settled, rankable
results?

## What works (source-verified)

- `buildSeasonLeaderboard`
  ([src/farmbench/season/reports.ts:243](/workspace/farmer-bench/src/farmbench/season/reports.ts:243))
  filters attempts through `isRankable`
  ([src/farmbench/runner/rankability.ts:158](/workspace/farmer-bench/src/farmbench/runner/rankability.ts:158))
  unless `includeExcluded: true`, throws `RangeError('Cannot build a ranked
  leaderboard: every attempt was excluded')` when nothing is rankable, and calls
  `assertNoAdapterDrift` so two adapter identities cannot share a median.
  Its live callers are `buildSeasonReport` (`reports.ts:352`),
  `runLeaderboard` (`cli/commands/leaderboard.ts:65`) and
  `src/_elysia/app/src/routes/seasons.ts#safeLeaderboard`.
- `buildSeasonReport` ([src/farmbench/season/reports.ts:319](/workspace/farmer-bench/src/farmbench/season/reports.ts:319))
  builds the official board only when at least one manifest is rankable
  (`manifests.some(isRankable)`), otherwise sets `leaderboard: null`; the
  all-attempts audit board is always built with `includeExcluded: true`. The
  basis defaults to `forced` so completed and bankrupt outcomes share a mark.
  It is called by `runSeasonCli` ([src/farmbench/season/cli.ts:343](/workspace/farmer-bench/src/farmbench/season/cli.ts:343))
  and by the dashboard `GET /api/seasons/:seasonId/report`.

## Probe result (seed 1)

`probes/probe-report-seam.seed1.ts` called `buildSeasonLeaderboard` with the
real attempts from the `--seed 1` 365-day manifest
(`probe-seed1-365:mock-model:1:1` and its replacement, both
`harness_error`/`excludedFromRanking: true`):

```
"real-manifest": {
  "threw": true,
  "message": "Cannot build a ranked leaderboard: every attempt was excluded"
}
```

So the builder correctly refuses to fabricate a rank from excluded attempts.

## What is broken or missing

1. **The builder is unreachable in a live season because no attempt settles.**
   The season run fails before any result is written: the result-record schema
   (`src/farmbench/runner/results.ts:94`) refuses two NAV keys emitted by
   `src/farmbench/engine/scoring.ts` (`fieldTileNavCents`,
   `npcCapacityAdjustmentCents`). See
   [08-evidence-and-settlement.md](08-evidence-and-settlement.md) for the
   fixed-seed probe. Every attempt becomes `harness_error`, and the report has
   nothing rankable to build from.
2. **One caller publishes without the gates.** `runLeaderboard`
   ([src/farmbench/cli/commands/leaderboard.ts:48](/workspace/farmer-bench/src/farmbench/cli/commands/leaderboard.ts:48))
   calls `buildSeasonLeaderboard(manifest.attempts)` (no `publication: true`)
   and then `writeLeaderboard(...)` with only an advisory `warnSmallBoard`
   message. It never calls `validityReleaseReport`/`evaluatePublicationGate`.
   A leaderboard written via `farmbench leaderboard <season>` therefore
   bypasses V1–V10.

## Fixes

- Fix the schema drift in `NavBreakdownSchema`
  ([src/farmbench/runner/results.ts:94](/workspace/farmer-bench/src/farmbench/runner/results.ts:94)):
  add optional `fieldTileNavCents: MoneySchema` and
  `npcCapacityAdjustmentCents: MoneySchema`.
- Gate `runLeaderboard` on the same publication decision as
  `farmbench publish`, or make its write path require a publishable validity
  report (or downgrade it to read-only).

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed-1 manifest probe)
- Outcome: rankability filter is correct, but a live season cannot reach it and
  the CLI leaderboard path bypasses the publication gates

