# Stage 4 — Mark-to-market

MTM P&L must be posted each night from the live close without double-counting realized P&L. Current source adds a real nightly state posting of mark/unrealized P&L, while cash is booked once at close/expiry — an intentional and correctly documented split.

## What works

- `markFuturesToMarket` computes `futuresMarkPriceCents(market, position, yearIndex, day)`, writes `markCents`, `unrealizedCents` and `lastMark*` onto each position, and returns a new market state (`src/farmbench/engine/market-system.ts:1027-1058`). Its comment states these are state postings, not cash postings, so realized P&L is booked once at close or expiry (`:1021-1025`).
- It runs on the live night path after `settleExpiredFutures` (`src/farmbench/engine/market-system.ts:251-253`), and its output is what `Observation` displays (`src/farmbench/engine/observe-views.ts:391-425`).
- `futuresMarkPriceCents` blends the deferred quote toward spot and converges exactly to spot on expiry (`src/farmbench/engine/markets.ts:494-518`), using `FUTURES_CONVERGENCE_DAYS = 120` (`:84-85`).
- Realized P&L posts through `futuresSettlementEntries` on voluntary close (`src/farmbench/tools/registry/markets.ts:852-869`), expiry (`market-system.ts:1090-1095`) and liquidation (`:849-855`). [[lat.md/events-markets#Contracts and futures]]

## What is broken or missing for an AI agent

- No nightly **cash** P&L entry is posted, so an agent watching `cashCents` sees no mark-to-market movement. That is defensible (unrealized P&L is not cash), but the unconsumed `unrealizedCents` field means the P&L is observable only through the `marketPositions` view, not through any ledger-derived report.
- `enforceFuturesMaintenance` does **not** use the stored MTM mark: it recomputes from spot `marketPrice` (`market-system.ts:837-839`), so a night can show an unrealized gain/loss from the deferred mark while the liquidation decision uses a different number (Stage 5).

## How to fix

Have maintenance consume the persisted `position.markCents` (or call `futuresMarkPriceCents` with the stored expiry) so MTM, warning and liquidation share one mark; optionally expose a `futuresPnl` view in the financial report that reconciles unrealized to realized P&L at close. [[lat.md/finance#Night settlement]]

## Evidence

- `src/farmbench/engine/market-system.ts:1021-1058,837-839,849-855,1090-1095`; `src/farmbench/engine/markets.ts:494-518`; `src/farmbench/tools/registry/markets.ts:852-869`; `src/farmbench/engine/observe-views.ts:391-425`.
- Probe unavailable; night wiring verified from source.
