# Findings and fixes

Ranked. Counts: Critical 0, High 0, Medium 1, Low 4.

## RANK-01 — Minimum ranked sample is advisory on the primary board path (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/results.ts#buildLeaderboard` (1135-1142, 1193-1195); `src/farmbench/season/reports.ts#buildSeasonLeaderboard` (143-146); `src/farmbench/runner/results.ts#exportLeaderboard` (1351); `src/farmbench/cli/commands/leaderboard.ts#warnSmallBoard` (18-44).
- Why: `buildLeaderboard` throws for `< MIN_RANKED_ATTEMPTS` only when `publication: true`, and neither `buildSeasonLeaderboard` nor `exportLeaderboard` sets it. `writeLeaderboard` does not enforce the minimum. A four-run board is written with `smallSample: true`; the hard block lives in the CLI wrapper and V10.
- Exact fix: pass `publication: true` from `buildSeasonLeaderboard`/`exportLeaderboard` when producing a public board (or add `requireMinimumSample` defaulting true for writers), keeping the annotated audit view behind an explicit flag.
- Regression (positive): a five-run board builds and writes.
- Regression (negative): a four-run board throws in the publication path instead of writing; the audit view still returns it annotated.
- Re-verified: `results.ts:1135-1142,1193-1195,1338-1354`; `season/reports.ts:126-147`; `cli/commands/leaderboard.ts:18-44,66,74` (source-verified).
- Improved fix: also re-check rankability inside the publication branch. With `allowExcluded: true` the min-sample check counts excluded runs (`results.ts:1135-1142` runs on unfiltered groups), so `publication: true` plus `allowExcluded: true` could publish an excluded run. When `publication` is true, require every record to be rankable regardless of `allowExcluded`.
- Improved regression (negative): a four-run board plus one excluded run still throws in publication mode.

## RANK-02 — `replaceHarnessFailedAttempt` has no in-repo live caller (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/season/manager.ts#replaceHarnessFailedAttempt` (276-334); exported at `src/farmbench/public/ops-season.ts:47`.
- Why: only tests and the public barrel reference it. The orchestration loop never declares a replacement, so same-seed recovery is manual.
- Exact fix: wire it into the season resume/repair path (or a CLI subcommand) and document it as operator-only if manual is intended.
- Regression (positive): a declared same-seed replacement satisfies `assertSeasonCloseable` after it starts.
- Regression (negative): a replacement on a different seed or a `declared`-only replacement still fails close.
- Re-verified: `season/manager.ts:276-334`; the only references are `tests/unit/season/manager.test.ts` and `src/farmbench/public/ops-season.ts:47` (source-verified).

## RANK-03 — Bare predicate treats an outcome-less record as rankable (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/rankability.ts#shouldExcludeFromRanking` (71-85).
- Why: the final outcome test is skipped when `outcome` is undefined, so `isRankable({})` is true.
- Exact fix: treat an undefined outcome as excluded (`return outcome === undefined || !RANKABLE_OUTCOMES.has(outcome)`), or document that callers must validate first.
- Regression (positive): `isRankable({ outcome: 'completed' })` and `{ score: { outcome: 'bankrupt' } }` remain true.
- Regression (negative): `isRankable({})` becomes false.
- Re-verified: `rankability.ts:83-85` (`outcome !== undefined && ...`) (source-verified).

## RANK-04 — `buildLeaderboard` can include excluded runs via `allowExcluded` (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/results.ts#buildLeaderboard` (1099-1107).
- Why: with `allowExcluded: true`, excluded/failed runs enter medians and summaries with no per-entry marker. The season/export callers do not use it, but it is a footgun on a public helper.
- Exact fix: keep `allowExcluded` for audit output only, annotate entries that contain excluded runs, or remove the option and require callers to pre-filter.
- Regression (positive): audit view includes the excluded run and is marked.
- Regression (negative): a ranked board without the flag still throws on an excluded run.
- Re-verified: `results.ts:1099-1107` (source-verified).

## RANK-05 — V10 is only as strong as the supplied count (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/validity/gates.ts#evaluateRankedSample` (571-581); `src/farmbench/validity/publish-gate.ts#readRankedAttemptCount` (documented at `lat.md/validity.md:75`).
- Why: V10 is conditional and trusts `rankedAttemptCount` from the board; a caller that supplies a padded count passes.
- Exact fix: recompute the count from validated attempt manifests/records rather than accepting it.
- Regression (positive): a real five-run board passes.
- Regression (negative): a padded count over four real runs fails.
- Re-verified: `gates.ts:570-581`; `publish-gate.ts:163-187` (board reader takes the smallest `runCount`); `evidence.ts:327` (a `v10.rankedAttemptCount` in the evidence JSON also survives normalization) (source-verified).

## New findings (enhancement pass)

## NEW-01 — V10 has two authorities: collection omits it, publish always injects it (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/validity/gates.ts#evaluateValidityGates` (287-298, 534-536); `src/farmbench/validity/publish-gate.ts#evidenceFromInput` (149-161); `src/farmbench/validity/evidence.ts#normalizeEvidenceInput` (327).
- Why: V10 is conditional in the default profile by design (`MANDATORY_GATE_IDS` excludes it; `lat.md/scoring.md:49`), so `validity-gates --collect` can report `publishable: true` with no ranked evidence at all. The publish CLI then always injects `v10` (zero without a board) and refuses. The same season is publishable from collection and non-publishable from publication, so the release artifact the workflow trusts and the gate the operator runs disagree.
- Exact fix: give V10 one authority. Either inject `v10` in `runCollection` from a supplied board/evidence (mirroring publish), or stop injecting it in `evidenceFromInput` and rely on the strict profile / explicit `v10` evidence. Do not repeat RANK-05's padded-count trust: recompute from manifests.
- Regression (positive): a season with a five-run board is publishable from both `--collect` and `publish`.
- Regression (negative): a season with no ranked board is not publishable from either path.
- Cross-report: same root cause as publication-gate F-01-02 (canonical there); this records the collection-side consequence.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| RANK-01 | Confirmed (Medium); fix improved to re-check rankability in publication mode |
| RANK-02 | Confirmed (Low) |
| RANK-03 | Confirmed (Low) |
| RANK-04 | Confirmed (Low) |
| RANK-05 | Confirmed (Low) |
| NEW-01 | New - Medium - V10 authority differs between `--collect` and `publish` |

Counts: confirmed 5, corrected 0, invalidated 0, superseded 0, needs-runtime 0,
new 1. Verdict unchanged: Partially functional.
