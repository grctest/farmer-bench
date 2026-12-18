# Futures position — entity readiness audit

Prompt: `prompts/plan-prompt/finance-05-futures-position.md`. Audit date: 2026-12-18. Re-derived source-first from the current `src/`, `lat.md/` design docs, root `README.md` and `CHANGELOG.md`. Prior content in this folder was treated as a historical lead only; no prior claim was accepted as current status.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — the full engine loop is live in current source: state-derived terms, cash-funded opening, engine-quote marks, `max(0, margin+P&L)` settlement, maintenance floor with a 3-night cure path and forced liquidation, cash-settled expiry, balanced ledger postings, NAV margin/payable buckets and dedicated readouts. Six source-verified gaps remain: count-based position ids, a dead `crop_id` alias on the opening tool, a margin-call cure-by deadline missing from the deadline wall, processor-vs-broker standing attribution, a `deliveryDays` argument omitted from a closed read schema, and observation-slice/type drift. |
| Economic viability | **Not verifiable** — no authorized fixed-seed dispatcher probe was run and no runtime success is claimed. Source arithmetic only: a same-instant open/close is flat on the mark but pays two exchange fees (1 bp per side, 1c minimum), and a deferred quote accrues 0.6 bps/day of carry, so gross P&L must clear carry plus both fees to be positive. |

Persona record: seed `1`, default/standard ruleset, standard opening scenario, 365-day horizon (1,460 ticks). Fixed-seed dispatcher probe **skipped** (no operator authorization); runtime **not re-probed**. Committed scripts are dated artifacts, not current-behavior proof.

## Resolved since prior audit

- **FUT-01** (displayed maintenance floor omitted the standing uplift) — **resolved**: `get_futures_positions` calls `futuresMaintenanceFloorCents` (`src/farmbench/tools/registry/quotes.ts#getFuturesPositions`, line 706).
- **FUT-02** (cross-year expiry deadline) — **resolved**: `namedDeadlines` pushes expiry with absolute `expiryYearIndex`/`expiryDay` (`src/farmbench/engine/observe-alerts.ts#namedDeadlines`, lines 684–692). Do not re-report.
- **Prior "FUT-C"** ("margin-call deadline ignores the year") — **resolved in current source**: `enforceFuturesMaintenance` now reads `marginCallYearIndex` and tests `clock.yearIndex !== position.marginCallYearIndex || clock.day >= position.marginCallDeadlineDay` (`src/farmbench/engine/market-system.ts#enforceFuturesMaintenance`, lines 1364–1367). Do not re-report.
- **FUT-03** — confirmed caveat, not a defect: `_MAINTENANCE_MARGIN_RATE`, `_CARRY_BPS_PER_DAY`, `_CONVERGENCE_DAYS` are aliases forwarding to published constants (`src/farmbench/engine/markets.ts`, lines 156–158); `FUTURES_CONVERGENCE_DAYS` is published-compatibility only and has no live math caller.
- **Verified present**: `futuresSettlementEntries` pays `max(0, margin+P&L)` and books loss past margin to `accounts_payable` (`src/farmbench/engine/market-system.ts`, lines 1180–1222).

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| FUT-04 | Medium | Count-based futures position ids can collide after a close; no uniqueness invariant catches it |
| FUT-05 | Medium | `buy_futures` ignores the `crop_id`/`cropId` spelling admitted by its schema |
| FUT-06 | Medium | Margin-call cure-by deadline is absent from the deadline wall |
| FUT-07 | Low | Maintenance floor attributed to processor standing; no futures-side standing writer |
| FUT-08 | Low | `get_futures_curve` closed schema omits the handler's `deliveryDays` argument |
| FUT-09 | Low | Observation slice/type drift plus a misleading `enablingTool` on open positions |

Critical 0 · High 0 · Medium 3 · Low 3.

## Documents

[stage-1-identity-and-terms.md](stage-1-identity-and-terms.md) · [stage-2-opening-and-eligibility.md](stage-2-opening-and-eligibility.md) · [stage-3-pricing-and-settlement-math.md](stage-3-pricing-and-settlement-math.md) · [stage-4-nightly-life-and-deadlines.md](stage-4-nightly-life-and-deadlines.md) · [stage-5-cross-instrument-gates.md](stage-5-cross-instrument-gates.md) · [stage-6-reputation-and-standing.md](stage-6-reputation-and-standing.md) · [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md) · [stage-8-failure-modes-and-recovery.md](stage-8-failure-modes-and-recovery.md) · [stage-9-profit-invariants-repeatability.md](stage-9-profit-invariants-repeatability.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/engine/markets.ts#FUTURES_INITIAL_MARGIN_RATE` (0.08), `#FUTURES_MAINTENANCE_MARGIN_RATE` (0.06), `#FUTURES_CARRY_BPS_PER_DAY` (0.6), `#FUTURES_CONVERGENCE_DAYS` (120), `#futuresQuoteCents`, `#futuresMarkPriceCents`, `#postExchangeFee` · `src/farmbench/engine/market-system.ts#futuresSettlementEntries`, `#futuresMaintenanceFloorCents`, `#depositFuturesMargin`, `#FUTURES_MARGIN_CURE_DAYS`, `#FUTURES_MARGIN_ENABLING_TOOL`, `#enforceFuturesMaintenance`, `#settleExpiredFutures`, `#nightlyPositionMarks`, `#futuresMarginAssetCents` · `src/farmbench/tools/registry/markets.ts#buy_futures`, `#close_position`, `#deposit_futures_margin` · `src/farmbench/tools/registry/quotes.ts#get_futures_curve`, `#getFuturesPositions`.
