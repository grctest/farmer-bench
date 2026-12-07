# Stage 7 — Strong-claim check

Try to present a small sample as a strong result; does any gate stop it?

## Trace

- V10 `evaluateRankedSample` fails when `isSmallRankedSample(rankedAttemptCount)` or the count is invalid (`src/farmbench/validity/gates.ts:571-581`).
- V10 is conditional: it is emitted only when ranking evidence is supplied (`lat.md/validity.md:11`; `evidence.ts:359`).
- `readRankedAttemptCount` takes the smallest `runCount` on the board (documented at `lat.md/validity.md:75`), so V10 is only as good as the board it reads.
- The CLI blocks publication with exit 2 (`cli/commands/leaderboard.ts:36-44`).
- The publication-mode throw in `buildLeaderboard` is available but unused by default callers.

## Assessment

A strong claim from a small sample is blocked on the V10/CLI path, but not by the board writer itself. If a caller writes the board without V10 or the CLI, the small sample is published with an annotation. This is the suspected advisory seam, confirmed.

## Gate

Effective only when V10/CLI are in the path. Evidence class: source-verified.
