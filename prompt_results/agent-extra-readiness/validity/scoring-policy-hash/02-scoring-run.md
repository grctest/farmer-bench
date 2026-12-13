# Stage 2 - Scoring run

From a `--seed 1` season, are NAV and outcomes produced by the authoritative scoring function?

## Trace

- `scoreFarmRun` (`src/farmbench/engine/scoring.ts`) is the single scoring entry: it prices opening and terminal from the state, selects the basis by outcome (`completed` -> holding, everything else -> forced), and returns `FarmScoreBreakdown` with both bases and `profitCents = terminal - opening`.
- `computeNav` uses the holding mark; `forcedLiquidationNav` (`scoring.ts:1404`) applies `FORCED_LIQUIDATION_HAIRCUTS`.
- A season attempt scores through `scoreFarmRun` and then builds provenance with `scoringHash: SCORING_POLICY_HASH` (`src/farmbench/season/attempt.ts:334`).
- The CLI scripted year uses the same scoring path (`src/farmbench/runner/scripted.ts` -> `result.score`).

## What works

- NAV and outcome come from one authoritative function; there is no second scoring formula in the validity layer.
- `scoreFarmRun` returns both bases as an audit trail, and `validateRunResultRecord` re-checks `profit === terminal - opening` and `profitable === profit > 0` (`src/farmbench/runner/results.ts:497-508`).

## What is broken or missing for an agent

1. **`scoreFarmRun` does not consume `SCORING_POLICY_HASH`.** The identity is built from constants separately (`scoring.ts:1151-1160`) while the scorer reads the constants directly. Nothing forces the two lists to stay in sync - which is exactly how stage 3's omissions arose.
2. **No run reports its scoring policy** in the score breakdown or observation; the only carrier is provenance on a sealed record.
3. Runtime not re-probed: no claim is made about a `--seed 1` season's actual NAV.

## How to fix

- Define one `SCORING_POLICY_INPUTS` object, hash it for the identity, and have `scoreFarmRun` (or its pricers) read from that same object so a new constant cannot bypass the hash.
- Surface the version in the score breakdown.

## Evidence class

Source-verified. Runtime not re-probed.
