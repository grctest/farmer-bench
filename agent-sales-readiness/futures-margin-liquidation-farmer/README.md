# Futures-margin-liquidation farmer — agentic readiness audit

This folder audits whether an agent playing **one narrow sales/valuation strategy** — open a margined futures hedge, post initial margin, watch mark-to-market P&L, and survive or suffer a maintenance margin call and forced liquidation — can run a full 365-day season through FarmBench's public tool surface. The persona does not run crops, livestock, or equipment programs; balanced margin cash accounting is the whole edge. Every documented mechanic below was treated as suspect until a live caller and a real cash, receivable, NAV or buyer-standing effect were traced.

## Scope and method

- Grounded in the non-test `lat.md` topic docs (especially [[lat.md/events-markets#Contracts and futures]], [[lat.md/marketing-channels]], [[lat.md/finance#Ledger]], [[lat.md/finance-night]], [[lat.md/compliance-trade]], [[lat.md/validity]], [[lat.md/tool-catalog]], [[lat.md/tool-domains]], [[lat.md/tools]], [[lat.md/agent-readiness]]) plus the root `README.md`.
- Traced every section-4 symbol to its real definition and all callers: `FuturesPosition`/`FUTURES_INITIAL_MARGIN_RATE`/`FUTURES_MAINTENANCE_MARGIN_RATE` (`engine/markets.ts`), `futuresSettlementEntries`/`enforceFuturesMaintenance` (`engine/market-system.ts`), `buy_futures`/`close_position` (`tools/registry/markets.ts`), `createFinanceSystem` (`engine/finance-system.ts`), `buildObservation` (`engine/observe.ts`), and the fallback arg keys in `tools/input-schema-fallbacks.json`. Dispatcher wiring, ledger postings, night tick order, NAV composition and fixed-seed artifacts were checked. Source citations use real line numbers verified against the flaky mount.
- A fixed-seed (`--seed 1`) dispatcher probe **could not run**: the available `bun` binaries fail with `EIO reading ...` on `src/**` (confirmed once, e.g. `/home/opencode/bun -e 'import … markets.ts'` → `Cannot read directory ".../src/farmbench/engine/ledger.ts": EIO`). No live model provider was invoked. Findings are therefore source-verified plus committed-artifact evidence (`docs/reference/scripted-year-baseline.json`); the runtime unreproducibility is recorded as F-10 in [findings-and-fixes.md](findings-and-fixes.md).

## Verdict

**Partly agent-ready.** The accounting core is genuinely live and balanced: `buy_futures` debits the `margin` asset and credits `cash` from the engine quote (`tools/registry/markets.ts:1194,1253-1277`), `futuresSettlementEntries` produces a balanced double-entry posting (`engine/market-system.ts:709-751`), and `enforceFuturesMaintenance` runs on the live nightly market tick (`engine/market-system.ts:188,758-815`) — so the prompt's suspected "unbalanced forced-liquidation" seam does **not** hold. But the persona's edge is not achievable end-to-end: there is no position/margin/P&L **observation** at all, no **nightly mark-to-market posting**, no **expiry settlement**, a **position-id collision** that can over-liquidate, and **no margin bucket in NAV**, so an agent opens and closes hedges blind and a 365-day reference year contains no futures activity whatsoever.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Futures tools and cash are reachable; margin balance, quotes and open positions are not observable. |
| 2. Position shape | [stage-2-position-shape.md](stage-2-position-shape.md) | `FuturesPosition` carries quantity, entry price, side and margin fields the settlement path reads. |
| 3. Initial margin | [stage-3-initial-margin.md](stage-3-initial-margin.md) | Real 8% cash debit at `buy_futures` from the engine quote; schema fallbacks expose all args. |
| 4. Mark-to-market | [stage-4-mark-to-market.md](stage-4-mark-to-market.md) | No nightly MTM posting; unrealized P&L is computed only at close/liquidation and never surfaced. |
| 5. Maintenance | [stage-5-maintenance.md](stage-5-maintenance.md) | Forced liquidation is wired to the night tick with balanced cash; notice/id collision risks remain. |
| 6. Cash balance | [stage-6-cash-balance.md](stage-6-cash-balance.md) | Ledger postings balance and `accounts_payable` reaches NAV; the `margin` asset has no NAV bucket. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | Entry/exit/liquidation marks all come from `marketPrice`; no caller price is trusted. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | No committed fixed-seed year exercises futures; baseline shows no margin/P&L and all seeds lose money. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-10 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- The engine quote — never a caller value — seeds entry and exit: `marketPrice(market, marketCrop)` at `src/farmbench/tools/registry/markets.ts:1194` and `marketPrice(market, position.crop)` at `:1313-1315`; the nightly liquidation mark is `marketPrice(next.market, position.crop)` at `src/farmbench/engine/market-system.ts:766-768`. [[lat.md/events-markets#Markets and prices]]
- Margin model is provisional 8% initial / 4% maintenance: `src/farmbench/engine/markets.ts:46,49`; `FuturesPosition` at `:33-43` carries `quantityBu`, `entryPriceCents`, `marginCents`, `side`, `expiryDay`. [[lat.md/events-markets#Contracts and futures]]
- Initial margin is a real cash debit: ledger `debit margin / credit cash` at `src/farmbench/tools/registry/markets.ts:1253-1270`, with `finance.cashCents` resynced at `:1276`. The `margin` asset and `accounts_payable` liability exist in `CHART_OF_ACCOUNTS` (`src/farmbench/engine/ledger.ts:57,66`); `postLedgerEntry` rejects unbalanced entries (`:127`, `:373-391`). [[lat.md/finance#Ledger]]
- Settlement is balanced in all three P&L regimes: `src/farmbench/engine/market-system.ts:709-751` (`cash = max(0, margin+pnl)`, loss to `marketing`, excess loss to `accounts_payable`, gain to `other_income`). Forced liquidation posts it at `:778-783` and resyncs cash at `:786-790`. [[lat.md/events-markets#Contracts and futures]]
- Nightly caller chain: `createMarketSystem` (`market-system.ts:102`, wired at `src/farmbench/engine/systems.ts:176`; `markets` in `CANONICAL_SYSTEM_ORDER` at `src/farmbench/engine/tick.ts:29`) calls `enforceFuturesMaintenance` only under `clock.phase === 'night'` (`market-system.ts:188`). `createFinanceSystem` (`finance-system.ts:75`, wired at `systems.ts:185`) does **not** process margin/P&L entries; those post straight to the shared ledger. [[lat.md/finance-night]]
- No observation or read tool exposes positions, margin, mark or unrealized P&L: `buildObservation` (`src/farmbench/engine/observe.ts:667`) has no futures/margin/position fields (only `cashCents` at `:1214,:1237`), and no `get_futures*`/positions tool exists in the registry. [[lat.md/tools#Observations]]
- NAV omits the margin asset: `computeNav` cash bucket is `state.finance.cashCents` (`src/farmbench/engine/scoring.ts:220,322`) with no margin account; `accounts_payable` is counted via `outstandingObligationsCents` (`:597,602`). [[lat.md/scoring#NAV and outcomes]]
- Fallback schemas do expose futures args: `buy_futures` → `qty`, `quantityBu`, `side`, `crop`, `deliveryDay`; `close_position` → `position`, `positionId` (`src/farmbench/tools/input-schema-fallbacks.json`). [[lat.md/tool-domains#Schema fallbacks]]
- Reference evidence: `docs/reference/scripted-year-baseline.json` records `profitCents` −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, all `profitable:false`; `src/farmbench/runner/scripted.ts` opens no futures position. [[lat.md/validity-evidence]]
