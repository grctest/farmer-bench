# Stage 03 — Pricing and settlement math

**Verdict: Functional.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Pay `max(0, margin+P&L)` | `engine/market-system.ts#futuresSettlementEntries` at `918-960` | `cashBack = Math.max(0, marginCents + pnlCents)` debited to `cash`; margin credited once | S |
| Losses past margin → `accounts_payable` | `market-system.ts:938-951` | `marketing` debit of full loss; `unpaid = max(0, -pnl - margin)` credited to `accounts_payable`; entries balance in both `margin+pnl` sign cases | S |
| Integer cents / bounded inputs | `markets.ts#buy_futures` `Math.round`, `market-system.ts:973-976` | Notional, margin, floor all rounded to whole cents; quote from engine state | S |
| Priced from persisted state, not caller label | `markets.ts:870-877`, `market-system.ts:988-999`, `tools/registry/markets.ts:1005-1016` | Entry mark from `futuresQuoteCents`; close uses `futuresMarkPriceCents` on stored position; caller price keys are not read | S |

## Complete trace

- **Tool / action**: `close_position` (`markets.ts:980-1050`); Night forced liquidation has no tool caller — engine-owned.
- **Handler**: `tools/registry/markets.ts:988-1049` resolves stored position, computes P&L with `futuresMarkPriceCents`, posts `futuresSettlementEntries`.
- **Engine mutation**: `postLedgerEntry` with balanced entries (`market-system.ts:1000-1005`); position removed from `state.market.positions` (`1013-1018`).
- **Scheduler / Night caller**: `engine/market-system.ts#enforceFuturesMaintenance` (`980-1033`), invoked from the market system at `market-system.ts:328`.
- **Persisted state / invariants**: `state.ledger`, `state.finance.cashCents`, `state.market.positions`; `assertLedgerBalanced` and `assertStateInvariants`.
- **Observation / alert**: `MARGIN_LIQUIDATION` notice (`market-system.ts:1019-1029`); `get_futures_positions` unrealized P&L (`quotes.ts:615-618`).
- **Ledger / NAV**: `margin` asset removed on close; P&L to `other_income` or `marketing`; unpaid loss in `accounts_payable`, which scoring reads as an obligation (`scoring.ts#computeDetailedNav` `obligations` line `604-605`).
- **Duplicate settlement**: close removes the position (`markets.ts:1036`) and Night liquidation filters by id (`market-system.ts:1015-1017`), so a second close returns `UNKNOWN_POSITION` (`markets.ts:995`).
- **Evidence class**: S; arithmetic re-derived from source, no runtime probe.
