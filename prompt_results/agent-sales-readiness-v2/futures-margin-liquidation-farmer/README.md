# Futures-margin-liquidation farmer — agentic readiness audit (v2)

**Verdict: Partially ready.** Initial margin, nightly mark-to-market, expiry settlement, forced liquidation and balanced cash/NAV are now genuinely live and covered by a committed fixed-seed scenario. **The single most important gap is that the agent-facing margin-call risk signal is computed from a different mark and a different notional than the liquidation rule** — `Observation` warns from the deferred mark against an entry-price-based floor, while enforcement liquidates on the spot close against a mark-based floor, with no proactive alert — so the "watch P&L and survive a call" loop is unsafe to steer.

**Lens:** initial/maintenance margin, mark-to-market P&L and forced liquidation must post balanced cash; one 365-day, fixed-seed, public-tool-surface season. No live model provider was invoked.

## Scope and method

- Grounded in root `README.md` and [[lat.md/marketing-channels#Contracts and futures]] (via [[lat.md/events-markets#Contracts and futures]]), [[lat.md/finance#Ledger]], [[lat.md/finance-night]], [[lat.md/compliance-trade]], [[lat.md/validity-evidence#Baselines]], [[lat.md/tool-catalog]], [[lat.md/tool-domains]], [[lat.md/agent-readiness]], [[lat.md/simulation]].
- Opened every section-4 symbol: `FuturesPosition`, `FUTURES_INITIAL_MARGIN_RATE`, `futuresSettlementEntries`, `enforceFuturesMaintenance`, `buy_futures`, `close_position`, `createFinanceSystem`, `buildObservation`, fallbacks; traced all callers, night wiring, ledger postings, NAV buckets and the committed artifact.
- One fixed-seed `--seed 1` probe was attempted; all bun binaries failed with `EIO reading ...` / `Input/output error` / missing paths. Source reads intermittently raised EIO and were retried. No probe result was fabricated; settlement evidence is source-verified plus `docs/reference/scripted-year-baseline.json`.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | `Observation` now exposes positions, margin, mark, P&L and expiry; no dedicated price/positions read tool. |
| 2. Position shape | [stage-2-position-shape.md](stage-2-position-shape.md) | `FuturesPosition` carries quantity, entry, margin and persisted mark/unrealized fields. |
| 3. Initial margin | [stage-3-initial-margin.md](stage-3-initial-margin.md) | 8% debit posts balanced `margin`/`cash` and resyncs `cashCents` on a live tool. |
| 4. Mark-to-market | [stage-4-mark-to-market.md](stage-4-mark-to-market.md) | Nightly MTM persists deferred mark/unrealized; no cash posting until close/expiry (by design). |
| 5. Maintenance | [stage-5-maintenance.md](stage-5-maintenance.md) | 6% floor with live forced liquidation; warning math and liquidation mark disagree. |
| 6. Cash balance | [stage-6-cash-balance.md](stage-6-cash-balance.md) | Balanced postings in every P&L regime and a real `margin` NAV bucket. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | Entry/exit/liquidation marks all engine-derived; schema still advertises an ignored price alias on sales. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Committed `futures_options_settlement` scenario proves balanced P&L; no stress/liquidation scenario. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-09 ranked, including verified mechanics and the EIO probe limitation. |

## Cross-cutting facts

- The clock is four phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts:20`, `src/farmbench/core/calendar.ts:30`; [[lat.md/simulation#Phase clock]]). The market step is evening-only (`src/farmbench/engine/markets.ts:377`).
- `FuturesPosition` fields are at `src/farmbench/engine/markets.ts:50-66` (`id`, `crop`, `expiryDay`, `expiryYearIndex`, `quantityBu`, `side`, `entryPriceCents`, `marginCents`, `markCents`, `unrealizedCents`, `lastMark*`). Initial rate 0.08 at `:71-72`; maintenance 0.06 at `:78-79`.
- Night wiring is real: `settleExpiredFutures`, `markFuturesToMarket`, `enforceFuturesMaintenance`, then limit orders, run in the market system's night branch (`src/farmbench/engine/market-system.ts:251-256`). [[lat.md/simulation#Tick ordering]]
- `futuresSettlementEntries` returns balanced `cash`/`margin` plus `marketing`/`other_income`/`accounts_payable` legs (`src/farmbench/engine/market-system.ts:780-822`). `enforceFuturesMaintenance` calls it and resyncs `cashCents` from the ledger (`:849-862`).
- NAV counts margin at par: `futuresMarginAssetCents` (`market-system.ts:911-913`) → `src/farmbench/engine/scoring.ts:408,436,473,494,515`. [[lat.md/scoring#NAV and outcomes]]
- Observation exposes `SalesObservation.marketPositions` (`src/farmbench/engine/observe.ts:643-644`) built at `src/farmbench/engine/observe-views.ts:379-426` (mark, unrealized, `marginAssetCents`, `marginCallRisk`, expiry, `enablingTool:'buy_futures'`).
- Pricing is engine-only: `buy_futures` uses `futuresQuoteCents` (`src/farmbench/tools/registry/markets.ts:707-714`), `close_position` uses `futuresMarkPriceCents` (`:841-845`); `IGNORED_SALE_PRICE_ARGS` rejects caller marks (`src/farmbench/engine/markets.ts:91-103`).
- Artifact: `docs/reference/scripted-year-baseline.json:95-124` records `futures_options_settlement` with `buy_futures`/`close_position` OK, `ledgerBalanced:true`, `targetValueFlowCents:3572`, `profitCents:-3`; driver steps at `src/farmbench/runner/scripted.ts:1038-1055`. [[lat.md/validity-evidence#Baselines]]
