# Stage 01 — Identity and terms

**Verdict: Partial (exposed and source-derived; readout floor defect FUT-01).**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Instrument is `futures position`, margin-marked | `engine/markets.ts#ForwardMarketingContract` is the *forward* shape; futures shape is `FuturesPosition` used at `tools/registry/markets.ts:923` | Separate, distinct instrument; forward type is not reused for futures | S |
| Initial margin 8% | `engine/markets.ts#buy_futures` consumer at `tools/registry/markets.ts:899-902`, constant `FUTURES_INITIAL_MARGIN_RATE` at `markets.ts:88` | `marginCents = max(1, round(notional * 0.08))`; engine quote only | S |
| Maintenance 6%, carry 0.6 bps/day, convergence 120d | `markets.ts#_MAINTENANCE_MARGIN_RATE` / `_CARRY_BPS_PER_DAY` / `_CONVERGENCE_DAYS` at `markets.ts:109-111`, canonical at `88-101` | Aliases forward to one authority; no duplicate value | S |
| Terms exposed by `get_futures_positions` | `tools/registry/quotes.ts#getFuturesPositions` at `quotes.ts:589-637` | Publishes position, mark, P&L, initial margin, expiry and enabling tool `close_position` | S |
| Caller-supplied rate/price/premium/deadline | `tools/registry/markets.ts#buy_futures` (`quoteDeliveryDay`, `entryPrice` from `futuresQuoteCents` at `870-877`; margin at `899-902`) | Caller supplies only side/qty/delivery day; entry price and margin are engine-derived | S |

## Complete trace

- **Public tool / action / schema**: `buy_futures` (order 63, `M/A/E`), `close_position` (order 64, `M/A/E`), `get_futures_positions` (order 75, `phase:'*'`, `readOnly:true`), `FUTURES_INITIAL_MARGIN_RATE = 0.08`, `FUTURES_MAINTENANCE_MARGIN_RATE = 0.06`, `FUTURES_CARRY_BPS_PER_DAY = 0.6`, `FUTURES_CONVERGENCE_DAYS = 120` (`engine/markets.ts:88-111`).
- **Registration / availability**: one entry per name in `tools/registry.ts#TOOL_REGISTRY` (frozen `TOOL_BY_NAME` rejects duplicates); `markets` domain; no placeholder shadow.
- **Handler**: `tools/registry/markets.ts:843-974` opens a position with id `FUT-<year>-<day>-<n>` (`markets.ts:922`), engine mark from `futuresQuoteCents` (`870-877`), `FUTURES_INITIAL_MARGIN_RATE` (`899-902`).
- **Engine mutation**: `postLedgerEntry` debits `margin`, credits `cash`, and appends the position to `market.positions` (`markets.ts:936-965`).
- **Scheduler / Night caller**: `engine/market-system.ts#enforceFuturesMaintenance` at `market-system.ts:328` (called from the market system); floor via `#futuresMaintenanceFloorCents` at `968-977`.
- **Persisted state / invariants**: `state.market.positions`, `state.ledger`, `state.finance.cashCents`; hub `engine/state/invariants.ts#assertStateInvariants`.
- **Observation / alert**: `get_futures_positions` (`quotes.ts:589`), `MARGIN_LIQUIDATION` notice (`market-system.ts:1019-1029`), `engine/observe-views.ts#futuresMarkPriceCents` consumer at `696-713`.
- **Ledger / NAV settlement**: `engine/scoring.ts#computeDetailedNav` includes a `margin` bucket (`scoring.ts:591,623`).
- **Finding**: FUT-01 — `quotes.ts:622-624` computes `maintenanceFloorCents = round(notional * FUTURES_MAINTENANCE_MARGIN_RATE)` while `market-system.ts#futuresMaintenanceFloorCents` applies `standingFactor = 1 + (50 - score)/500`. A low-standing broker's readout understates the real call threshold. Fix: invoke the authority (`futuresMaintenanceFloorCents(state, position, markCents)`) from `quotes.ts`.
- **Evidence class**: all rows S; no runtime probe.
