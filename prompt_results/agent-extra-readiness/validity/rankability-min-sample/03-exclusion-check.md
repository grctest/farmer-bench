# Stage 03: Exclusion check — does exclusion remove or only label?

Audit lens: only rankable outcomes enter leaderboards and small samples cannot be published as strong results. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`buildSeasonLeaderboard` (`season/reports.ts:109-130`) filters manifests with `isRankable` before calling `buildLeaderboard`, and throws `RangeError` when nothing is rankable — a fully failed season gets no board ([S]). `buildLeaderboard` (`results.ts:976-984`) independently rejects excluded records unless `allowExcluded:true`, so exclusion is removal, not a label ([S]).

## What is broken or missing for an AI agent

The `allAttemptsLeaderboard` in `buildSeasonReport` (`reports.ts:171-173`) passes `includeExcluded:true`; it intentionally keeps excluded attempts for audit but uses the same `Leaderboard` schema as the ranked board, so a consumer can mistake it for the ranked one ([S]).

## How to fix it

Emit a `kind: 'audit' | 'ranked'` discriminator on `Leaderboard` and require `kind === 'ranked'` for publication; keep the audit board read-only ([S]).

## Evidence

Source-verified through both filter layers ([S]); no publication-ranked test used the audit board in the probed paths ([S]).

## Design references

- `lat.md/scoring.md#Rankability and validity gates` (43-49) — `isRankable`, `MIN_RANKED_ATTEMPTS=5`, conditional V10.
- `lat.md/validity.md#Publication gates` (7-11) — V10 emitted only when ranking evidence supplied.
- `lat.md/season-workflows.md#Reports` (41-47) — ranked board filters excluded attempts.
- `lat.md/design-decisions.md#Evidence over claims` (55-57) — optional sections fail closed.
- `README.md`.
