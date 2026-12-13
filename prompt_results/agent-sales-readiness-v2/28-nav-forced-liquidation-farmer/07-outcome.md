# Stage 7 - Outcome

Question: check `scoreFarmRun` and `RANKABLE_OUTCOMES`; is the agent's season actually ranked on realized value?

## Evidence chain

- `scoreFarmRun` (`src/farmbench/engine/scoring.ts:1320-1396`) always computes both bases at opening and terminal, resolves the outcome (bankruptcy is authoritative, `:1326-1329`), selects holding for `completed` and forced otherwise (`:1350-1376`), and returns `profitCents = terminal.total - opening.total`.
- `RANKABLE_OUTCOMES` is `new Set(['completed', 'bankrupt'])` (`src/farmbench/runner/rankability.ts:12`); `shouldExcludeFromRanking` excludes failure classes and bad delegated-review telemetry (`rankability.ts:24-85`), and `isRankable` negates that (`:87-90`).
- Leaderboards read the forced basis for medians (`lat.md/scoring.md`, `orchestration.ts#medianNavByModel`).

## What works

The season is ranked on NAV, with bankruptcy forced to the liquidation basis and both outcomes admitted. The outcome is not a caller claim: a bankrupt terminal state cannot select the holding basis.

## What is broken or missing

- **Ranking is on NAV marks, not realized value.** `scoreFarmRun` never reads actual sale proceeds; a completed run ranks on the holding mark, which includes un-sold inventory, growing crops and book marks at full value. The prompt's "ranked on realized value" is only true in the sense that the forced basis approximates liquidation for non-completed runs.
- A `bankrupt` run is rankable and scored on the optimistic forced mark (stage 5), which can make bankruptcy look less bad than the sales it actually forced.
- `isRankable` admits a `bankrupt` outcome with no check that the forced basis was actually posted (the posting is in `season/attempt.ts#terminalSettlementPosting`).

## Agent impact

An agent can improve rank by holding appreciated book marks rather than selling, and a bankrupt run is not penalized by its realized shortfall.

## Fix

- Consider a realized-cash cross-check in the rankability record (e.g. flag a wide holding-vs-forced gap for the validity gates).
- Ensure a rankable bankrupt attempt has the terminal settlement posting recorded.
