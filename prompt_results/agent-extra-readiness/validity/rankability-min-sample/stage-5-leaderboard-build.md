# Stage 5 — Leaderboard build

Trace building the leaderboard; does it consume only rankable outcomes?

## Trace

- `buildLeaderboard` validates each record, rejects non-rankable records unless `allowExcluded`, groups by `[provider, modelKey]`, and computes median terminal NAV per group (`src/farmbench/runner/results.ts:1088-1230`).
- `buildSeasonLeaderboard` passes already-filtered records and `basis: 'forced'` (`src/farmbench/season/reports.ts:143-146`).
- `exportLeaderboard` passes filtered records (`results.ts:1351`).
- `validateLeaderboard` re-checks median, min/max, basis consistency, rank ties and per-run profit reconciliation (`results.ts:1233-1335`).

## Assessment

The board consumes only rankable outcomes on the normal paths. The `allowExcluded` audit path is opt-in and not used by the season/export callers.

## Gate

Effective. Evidence class: source-verified.
