# Futures-margin-liquidation farmer — agentic readiness audit (agent-sales-readiness-v2)

**Verdict: Operationally ready with a mark-consistency defect.** Initial margin, balanced P&L, forced liquidation, NAV margin bucket and tool wiring are live. Maintenance enforcement recomputes P&L from spot rather than the persisted deferred mark, and the observation's margin-call risk uses a different floor than enforcement.

**Lens:** Initial and maintenance margin, mark-to-market P&L and forced liquidation must post balanced cash. **Persona:** seed-1 agent opening a hedge, watching marks and surviving a margin call.

## Method and evidence labels
- Design grounding: `lat.md/marketing-channels.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/compliance-trade.md`, `lat.md/events-markets.md#Markets and risks#Contracts and futures`, plus `README.md`.
- Evidence: **source-verified**, **runtime-probed** (Node 26 TS loader, seed 1), **committed-artifact**. No bun/dispatcher season, no model provider, no edits outside this folder.

## Document index
| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | WORKS with one risk-flag mismatch against enforcement. |
| 2. Position shape | [stage-2-position-shape.md](stage-2-position-shape.md) | WORKS; one stale maintenance-percent comment. |
| 3. Initial margin | [stage-3-initial-margin.md](stage-3-initial-margin.md) | WORKS: 8% debited on `buy_futures`. |
| 4. Mark-to-market | [stage-4-mark-to-market.md](stage-4-mark-to-market.md) | WORKS: expiry-aware marks persisted nightly. |
| 5. Maintenance | [stage-5-maintenance.md](stage-5-maintenance.md) | DEFECT: enforcement uses spot, not the persisted mark. |
| 6. Cash balance | [stage-6-cash-balance.md](stage-6-cash-balance.md) | WORKS: balanced ledger + NAV margin bucket; no named finance hook. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | WORKS: entry and mark engine-derived. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | REAL CASH, but lens is a spot-price proxy. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 5 open + 1 works note |
| Evidence log | [verification.md](verification.md) | probe inventory, artifact evidence, boundaries |

## Cross-cutting facts
- `FUTURES_INITIAL_MARGIN_RATE = 0.08`, `FUTURES_MAINTENANCE_MARGIN_RATE = 0.06`, `FUTURES_CARRY_BPS_PER_DAY = 0.6`, `FUTURES_CONVERGENCE_DAYS = 120` (`engine/markets.ts:88-101`). (**source-verified**)
- `createMarketSystem` night path calls `settleExpiredFutures`, `markFuturesToMarket`, `enforceFuturesMaintenance`, `settleLimitOrdersNight`, `markOptionsToMarket`, `postOptionMarginCalls` (`engine/market-system.ts:326-331`). (**source-verified**)
- Probes: profit entries `(cash +1200, margin −800, other_income −400)`; loss beyond margin `(margin −800, marketing +1200, accounts_payable −400)`. (**runtime-probed**)
- Committed artifact: seeds 1/2/3 `profitable:false`; lens rows use `marketLens` spot prices. (**committed-artifact**)

## Now-fixed since the prior sweep
- **Prior "no futures position/margin view in Observation" is RESOLVED:** `engine/observe-views.ts:693-731` publishes a `marketPositions.futures` slice with mark, unrealized, margin, expiry and `marginCallRisk`. (**source-verified**)
- Balanced P&L, forced liquidation and NAV margin bucket remain live; no regression. (**source-verified**)
