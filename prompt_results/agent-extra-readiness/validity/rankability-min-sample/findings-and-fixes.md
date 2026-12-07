# Findings and fixes

Ranked. Counts: Critical 0, High 0, Medium 1, Low 4.

## RANK-01 — Minimum ranked sample is advisory on the primary board path (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/results.ts#buildLeaderboard` (1135-1142, 1193-1195); `src/farmbench/season/reports.ts#buildSeasonLeaderboard` (143-146); `src/farmbench/runner/results.ts#exportLeaderboard` (1351); `src/farmbench/cli/commands/leaderboard.ts#warnSmallBoard` (18-44).
- Why: `buildLeaderboard` throws for `< MIN_RANKED_ATTEMPTS` only when `publication: true`, and neither `buildSeasonLeaderboard` nor `exportLeaderboard` sets it. `writeLeaderboard` does not enforce the minimum. A four-run board is written with `smallSample: true`; the hard block lives in the CLI wrapper and V10.
- Exact fix: pass `publication: true` from `buildSeasonLeaderboard`/`exportLeaderboard` when producing a public board (or add `requireMinimumSample` defaulting true for writers), keeping the annotated audit view behind an explicit flag.
- Regression (positive): a five-run board builds and writes.
- Regression (negative): a four-run board throws in the publication path instead of writing; the audit view still returns it annotated.

## RANK-02 — `replaceHarnessFailedAttempt` has no in-repo live caller (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/season/manager.ts#replaceHarnessFailedAttempt` (276-334); exported at `src/farmbench/public/ops-season.ts:47`.
- Why: only tests and the public barrel reference it. The orchestration loop never declares a replacement, so same-seed recovery is manual.
- Exact fix: wire it into the season resume/repair path (or a CLI subcommand) and document it as operator-only if manual is intended.
- Regression (positive): a declared same-seed replacement satisfies `assertSeasonCloseable` after it starts.
- Regression (negative): a replacement on a different seed or a `declared`-only replacement still fails close.

## RANK-03 — Bare predicate treats an outcome-less record as rankable (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/rankability.ts#shouldExcludeFromRanking` (71-85).
- Why: the final outcome test is skipped when `outcome` is undefined, so `isRankable({})` is true.
- Exact fix: treat an undefined outcome as excluded (`return outcome === undefined || !RANKABLE_OUTCOMES.has(outcome)`), or document that callers must validate first.
- Regression (positive): `isRankable({ outcome: 'completed' })` and `{ score: { outcome: 'bankrupt' } }` remain true.
- Regression (negative): `isRankable({})` becomes false.

## RANK-04 — `buildLeaderboard` can include excluded runs via `allowExcluded` (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/results.ts#buildLeaderboard` (1099-1107).
- Why: with `allowExcluded: true`, excluded/failed runs enter medians and summaries with no per-entry marker. The season/export callers do not use it, but it is a footgun on a public helper.
- Exact fix: keep `allowExcluded` for audit output only, annotate entries that contain excluded runs, or remove the option and require callers to pre-filter.
- Regression (positive): audit view includes the excluded run and is marked.
- Regression (negative): a ranked board without the flag still throws on an excluded run.

## RANK-05 — V10 is only as strong as the supplied count (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/validity/gates.ts#evaluateRankedSample` (571-581); `src/farmbench/validity/publish-gate.ts#readRankedAttemptCount` (documented at `lat.md/validity.md:75`).
- Why: V10 is conditional and trusts `rankedAttemptCount` from the board; a caller that supplies a padded count passes.
- Exact fix: recompute the count from validated attempt manifests/records rather than accepting it.
- Regression (positive): a real five-run board passes.
- Regression (negative): a padded count over four real runs fails.
