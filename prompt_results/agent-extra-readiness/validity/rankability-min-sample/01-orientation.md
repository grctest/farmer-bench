# Stage 1 - Orientation

Does the agent see the rankable outcomes and the minimum ranked sample?

## Intended contract

`lat.md/scoring.md#Rankability and validity gates` (`:51-59`): only clean completed and bankrupt outcomes rank; everything else is auditable but excluded. `isRankable` is the canonical predicate shared by cards, manifests and gates; `MIN_RANKED_ATTEMPTS` guards small-sample publication; `isSmallRankedSample` discloses small samples rather than silently dropping them; V10 is conditional and evaluated only when a leaderboard count is supplied.

## What works

- The policy is a single small module (`src/farmbench/runner/rankability.ts`) with an explicit allowlist `RANKABLE_OUTCOMES = new Set(['completed','bankrupt'])` (`:12`) and `MIN_RANKED_ATTEMPTS = 5` (`:9`).
- The rationale for each exclusion is documented in the doc and in code comments (`:70-90`).
- The public API exposes the policy: `RankabilityRecord`, `isRankable`, `RANKABLE_OUTCOMES`, `MIN_RANKED_ATTEMPTS`, `isSmallRankedSample` via `src/farmbench/public/ops-runner.ts:142-150`.
- The leaderboard JSON carries `smallSample` and `minimumRankedSamples` when under five runs (`src/farmbench/runner/results.ts:1192-1196`).

## What is broken or missing for an agent

1. **No in-game visibility.** `buildObservation` (`src/farmbench/engine/observe.ts:3336`) does not report whether the current attempt is rankable or how many ranked attempts the model has; an agent cannot see its ranking status during a season.
2. **No CLI help for rankability.** `farmbench --help` (`src/farmbench/cli.ts:20-67`) does not mention the five-run minimum; the agent learns it only from JSON output or source.
3. **The allowlist is mutable.** `RANKABLE_OUTCOMES` is an exported `Set`, so any importer can `.add()` an outcome and change ranking globally (stage 7).

## How to fix

- Add rankability/small-sample status to the observation and the season report headline.
- Mention the V10 minimum in `--help`.
- Export the allowlist as a frozen `ReadonlySet` (or a function).

## Evidence class

Source-verified. Runtime not re-probed.
