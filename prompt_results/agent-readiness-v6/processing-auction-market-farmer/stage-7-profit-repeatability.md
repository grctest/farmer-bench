# Stage 7 - Profit and repeatability

Can a fixed-seed 365-day outlet-discipline strategy complete a second sale cycle and reach terminal state, and how do wrong-routing, blocked sales or missed pickups change net cash?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | all outlets and reports exist |
| Reachable | Pass | slots/cash/gates checked |
| Executed | Pass | settlement helpers are live |
| Effective | **Not established** | no runtime probe |
| Observable/recoverable | Pass | rejection/recovery paths exist |
| Settled/durable | Pass | ledger + slot ledger |
| Repeatable/economical | **Not established** | no 365-day run |

## Trace

- **Tool/schema:** outlet tools + `get_financial_report`/score.
- **Registration/availability:** as stages 2-6.
- **Handler:** as stages 2-6.
- **Engine mutation:** as stages 2-6.
- **Scheduler/Night caller:** `settleDueProcessing`, market rhythm.
- **Persisted state/invariants:** ledger, slots, inventory.
- **Observation/alert:** cash-flow and queue.
- **Ledger/NAV:** `scoreFarmRun`.
- **Source symbols:** `src/farmbench/engine/livestock-processing.ts#auctionFeeSchedule`, `#cullSettlementCents`; `src/farmbench/engine/market-system.ts#settleDueProcessing`; `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- **Evidence class:** source-verified mechanics; economics **not re-probed**.

## Assessment

Technical mechanics support a second sale cycle (slots replenish daily, receivables clear once, cash is ledger-derived). Whether outlet discipline is *profitable* is **not established** by a source-only audit. No profitability claim is made for seed 42 or any seed.
