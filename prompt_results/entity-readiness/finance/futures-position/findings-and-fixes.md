# Findings and fixes — Futures position (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Fully functional**. Technical support: Standing-aware floor readout, cross-year expiry deadlines and max(0, margin+P&L) settlement with payables are live. Economic result: No entity economics evidence; no runtime provider run.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents`, `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, `src/farmbench/engine/market-system.ts#futuresSettlementEntries`.

## Open findings

### FUT-03 — Underscore constants are aliases (informational)
`markets.ts:109-111` aliases forward to canonical constants at `:88-101`; `market-system.ts` consumes the canonical alias. No divergent second table exists. **source-verified.**
- Exact fix: none; if consolidating, update the consumer name first.
- Positive regression: all six exports resolve to published values.
- Negative regression: no module defines a second maintenance/carry/convergence literal.


## Resolved since the prior audit

**FUT-02** is resolved: deadline wall moved to `observe-alerts.ts#namedDeadlines` with absolute ordinals and no same-year filter. FUT-01 and FUT-03 reproduce.


- **Resolved:** FUT-01 — readout calls `market-system.ts#futuresMaintenanceFloorCents`, so the displayed floor includes the standing uplift. Evidence: **source-verified**.
- **Resolved:** FUT-02 — cross-year expiry in `observe-alerts.ts#namedDeadlines` with absolute ordinals. Evidence: **source-verified**.
- **Resolved:** `market-system.ts#futuresSettlementEntries`, #depositFuturesMargin and #FUTURES_MARGIN_ENABLING_TOOL give a live cure path. Evidence: **source-verified**.
- **FUT-01 — RESOLVED since the prior audit:** closed by current source symbols `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents`, `src/farmbench/engine/observe-alerts.ts#namedDeadlines`; the prior open claim no longer reproduces. Evidence: **source-verified**.
- **FUT-02 — RESOLVED since the prior audit:** closed by current source symbols `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents`, `src/farmbench/engine/observe-alerts.ts#namedDeadlines`; the prior open claim no longer reproduces. Evidence: **source-verified**.

## Verified present (no finding)
Margin/constants single-sourcing, `futuresSettlementEntries` paying `max(0, margin+P&L)` with losses past margin to `accounts_payable`, market-truth marks, unique ids, covenant/lien gates, balanced ledger and NAV survival — all **source-verified**.

## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Fully functional**. Core gap: FUT-03 underscore constants are aliases, not a second authority. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.
