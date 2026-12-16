# Stage 3 - Exclusion check

## Are non-rankable outcomes excluded or merely flagged?

**Excluded by default, flagged in the audit view (source-verified).**

- `buildSeasonLeaderboard` filters with `isRankable` unless
  `includeExcluded: true`, and throws if nothing remains (reports.ts:252-260).
- `buildLeaderboard` throws `TypeError` when any validated record is not
  rankable, unless `allowExcluded: true` (results.ts:1102-1109). The audit
  option explicitly permits ranking excluded records.
- `leastLossRanking` filters through `isRankable`
  (rankability.ts:122-123).
- `src/farmbench/runner/results.ts#buildRunReport` and the leaderboard CLI also
  filter (per `lat.md/cli-commands.md`).

## Where "flag only" happens

`buildLeaderboard` (without `publication`) still includes a model group of
size < 5 and marks it `smallSample: true` (results.ts:1193-1197). That is
disclosure, not exclusion, and the docs say exactly that.

## Residual risk

`allowExcluded: true` is a legitimate audit view but produces a `Leaderboard`
object indistinguishable in shape from a ranked one; nothing stamps it
`ranked: false`. A downstream consumer could treat it as official.
