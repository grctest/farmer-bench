# Stage 7 — Outcome

`scoreFarmRun` and `RANKABLE_OUTCOMES` are live and reachable: season orchestration calls `isRankable`, the score always carries both bases, and only `completed`/`bankrupt` outcomes rank. The persona's concern is that ranking uses NAV rather than realized liquidation value, and no outcome records a liquidation payout or book-to-realized delta.

## What works

- `scoreFarmRun` (`src/farmbench/engine/scoring.ts:718-754`) computes profit as `terminal.total − opening.total` (`:743`), sets `profitable: profitCents > 0` (`:748`), resolves bankruptcy authoritatively (`:726-727`) and attaches both bases (`:750-751`). [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]]
- `RANKABLE_OUTCOMES = new Set(['completed','bankrupt'])` (`runner/rankability.ts:9`); `isRankable` (`:65`) is called by `season/orchestration.ts:575` and published via `public/ops-runner.ts:140`. [[lat.md/scoring#Scoring and benchmark#Rankability and validity gates]]
- `SCORING_POLICY_HASH` (`:623-633`) versions the basis rule and haircut tables, and `scripts/check-reference-year.ts` verifies published `profitable` flags bidirectionally. [[lat.md/validity-evidence#Validity evidence#Baselines]]

## What is broken or missing for an AI agent

- Ranking uses `terminal.total`, which for `completed` is the holding mark (`:740-743`); no realized liquidation payout enters the score because `terminalSettlementPayout` is unwired (F-02). (F-02)
- `terminalLiquidationBeatsHolding` (`:1119-1134`) is the anti-gaming proof, but with no caller in the run lifecycle the proof is not applied to agent runs.
- Observation exposes no `outcome`/`isRankable` field, so the agent cannot tell during the season whether its current path will rank. (F-05)

## How to fix

1. Feed `terminalSettlementPayout(...).payoutCents` into the terminal basis and the attempt manifest so rankable outcomes reflect realized liquidation value.
2. Call `terminalLiquidationBeatsHolding` in the validity gate and fail closed if it returns true.
3. Add `outcome`/`isRankable` to `Observation` and to the score card.

## Evidence

`scoring.ts:623-633,718-754,1009-1134`; `runner/rankability.ts:9,65`; `season/orchestration.ts:575`; `public/ops-runner.ts:140`; `docs/reference/scripted-year-baseline.json:14-44`. Probe unavailable (EIO).
