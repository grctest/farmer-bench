# 04 — Mark-to-market

Does `futuresSettlementEntries` post a real P&L entry each night from the live close?

## What works

- The Night market funnel runs `markFuturesToMarket` at night, after `settleExpiredFutures` (`src/farmbench/engine/market-system.ts:574`-`:575`).
- `markFuturesToMarket` (`market-system.ts:2247`) marks every open position with `futuresMarkPriceCents` (`markets.ts:754`), which uses the same term-structure quote as entry. It persists `markCents`, `unrealizedCents`, `lastMarkYearIndex` and `lastMarkDay`. A position opened and marked on the same day is flat.
- Unrealized P&L is carried in NAV by `openPositionMarkToMarketCents` (`market-system.ts:1561`) plus the `margin` ledger asset (`futuresMarginAssetCents`), wired in `src/farmbench/engine/scoring.ts:922`-`:925`.
- Realized P&L is posted **once** through `futuresSettlementEntries` (`market-system.ts:1257`) at voluntary close, expiry (`settleExpiredFutures`), or forced liquidation (`enforceFuturesMaintenance`). The balanced cases are covered in 06-cash-balance.
- This matches the published design: `lat.md/finance.md` says the nightly mark reconciles to the single close/expiry posting instead of double-counting, and `markFuturesToMarket` states marks are state postings, not cash postings.

## Seed-1 probe evidence

- Day 5: `FUT-0-1-001` short 8,000 at 463 marked at 474 → `unrealizedCents: -88000`; `FUT-0-1-002` long 8,000 → `+88000`. No cash posting occurred for the mark.
- The `marginFloorCents` of 227,520 vs `equityCents` 208,320 on `FUT-0-1-001` triggered the margin call while cash was unchanged by the unrealized move (day-5 cash 9,260,471c; NAV 22,050,733c).
- `settleExpiredFutures` on day 3 settled `FUT-0-1-004` at the expiry mark: cash debit 151,200, margin credit 147,200, other income credit 4,000.

## What is broken or missing

1. **No nightly cash posting.** The prompt's literal ask ("post a real P&L entry each night from the live close") is not met: mark-to-market is a persisted state/variance, and cash is only settled once on close/expiry/liquidation. This is documented intent (cash-settled at close), and NAV is correct, so it is a design choice rather than an economic gap — but a downstream agent that expects daily variation-margin cash can see a large unrealized loss with cash untouched until close.
2. **`nightlyPositionMarks` has no live caller.** It is published in `lat.md/finance.md` and implemented at `market-system.ts:2231`, but the only callers are unit tests; observation and `get_futures_positions` recompute the same values independently.
3. **The observation slice that carries the nightly mark is pruned** (F-03), so the `unrealizedCents` persisted by `markFuturesToMarket` is invisible in the default `get_observation` response.

## Fixes

- Keep the close-only cash model (it matches the docs) but state it explicitly in `buy_futures`/`get_futures_positions` descriptions ("unrealized P&L is mark-to-market in NAV, cash settles at close/expiry").
- Wire `nightlyPositionMarks` into the observation slice (budgeted) or delete the dead helper.
- Fix the `marketPositions` budget prune (F-03) so the persisted mark actually reaches the agent.

## Evidence

- Source: `src/farmbench/engine/market-system.ts#markFuturesToMarket`, `#futuresPositionMarks`, `#nightlyPositionMarks`, `#openPositionMarkToMarketCents`; `src/farmbench/engine/scoring.ts` (margin bucket); `src/farmbench/engine/markets.ts#futuresMarkPriceCents`.
- Probe: day 4-6 snapshots in [probes/probe-futures-margin.seed1.out](probes/probe-futures-margin.seed1.out); `AFTER_NIGHT_DAY3_EXPIRY`.
- Docs: `lat.md/finance.md` (nightly mark), `lat.md/events-markets.md#Contracts and futures`.

