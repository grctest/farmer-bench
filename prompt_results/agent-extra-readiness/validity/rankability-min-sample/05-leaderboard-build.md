# Stage 5 - Leaderboard build

Does `buildLeaderboard` consume only rankable outcomes?

## Documented contract

- `lat.md/runner-internals.md#Results and provenance`: `buildLeaderboard`
  rejects excluded/failure-classified records, mixed seasons, duplicate run
  ids and provenance-identity mismatches, refuses a record lacking the
  requested basis, and with `{ publication: true }` fails closed below
  `MIN_RANKED_ATTEMPTS` per model.
- `lat.md/scoring.md#Rankability and validity gates`: the board needs one
  provenance identity per board and `README.md` says "only attempts with clean
  outcomes and passing evidence can rank".

## What the code does

`src/farmbench/runner/results.ts#buildLeaderboard` (1160-1311):

- validates every input with `#validateRunResultRecord` (refuses a failed
  record that is not excluded, and a ranked outcome carrying a failure class);
- throws if any record is not rankable, unless `allowExcluded`;
- requires one season, one provenance identity
  (`#resultProvenanceIdentityKey` over rules/catalog/scoring/engine-build/
  season commitment), unique run ids;
- groups by provider + modelKey, medians the requested basis,
  `#rankedTerminalNav` refuses a missing holding/forced basis instead of
  substituting the terminal mark;
- assigns dense-modified ranks with ties sharing a rank;
- validates the result with `#validateLeaderboard`.

`src/farmbench/season/reports.ts#buildSeasonLeaderboard` (242-269) pre-filters
rankable manifests, refuses adapter drift, and passes `publication` through.
`#buildSeasonReport` (315-413) also emits `leastLoss` and an explicit
all-attempts audit board.

## What works

The core build is honest: no excluded record can enter without an explicit
`allowExcluded`, one season and one provenance identity are enforced, a
duplicate run cannot double-count, and a missing basis is a hard error rather
than a quiet substitution. The median rule is shared with the season/report
paths through `runner/stats.ts#median`.

## What is broken

- **RB-04 (High).** `#exportLeaderboard` (1419-1435) calls
  `buildLeaderboard(records)` with no options. Default `basis` is `'terminal'`
  (1225), which is the holding mark for a completed attempt and the forced
  mark for every other outcome, so a season containing both is ranked across
  two valuation bases. `buildSeasonLeaderboard` deliberately defaults to
  `forced` (reports.ts:266) exactly to avoid this. The same call also skips
  the `publication` gate, so a one-run-per-model board is written to
  `seasons/~<id>/leaderboard.json` through `writeLeaderboard`.
- **RB-05 (Medium, shared with stage 6).** `publication` is opt-in. The
  default `buildLeaderboard` path assigns ranks and only sets
  `smallSample: true` (`results.ts:1274-1276`). Among production callers only
  `season run` passes `publication: true` (`season/cli.ts:289`); the
  `leaderboard` CLI does not (`cli/commands/leaderboard.ts:65,73`).
- **RB-12 (Medium).** `season/orchestration.ts#medianNavByModel` (677-695)
  publishes a per-model median from any number of rankable attempts with no
  small-sample marker; `OrchestrationResult.medianNavCentsByModel` is printed
  by the season CLI (`season/cli.ts:346`). It is the same number as the board's
  median without the board's disclosure.
- **RB-18 (Low).** The minimum counts rows, not distinct seeds. A same-seed
  harness replacement is a new row (`replaceHarnessFailedAttempt` copies the
  seed), so five rows can represent four distinct environments. Neither
  `buildLeaderboard` nor V10 checks seed uniqueness.

## Fix

1. `exportLeaderboard`: `buildLeaderboard(records, { basis: 'forced',
   publication: true })` (or thread caller options), matching
   `buildSeasonLeaderboard`.
2. Add a `distinctSeeds` guard to `buildLeaderboard` before the minimum-sample
   check, or count unique `baseSeed`/effective seeds in the group.
3. Annotate `medianNavCentsByModel` with `{ runCount, smallSample }` or drop it
   from the CLI envelope in favour of the already-disclosed board.
