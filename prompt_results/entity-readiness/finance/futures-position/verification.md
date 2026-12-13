# Verification - futures position

Date: 2026-12-13. Workspace: `/workspace/farmer-bench`. Source-only audit.

## What was done

- Read the design map: `lat.md/finance.md`, `lat.md/finance-night.md`,
  `lat.md/information-programs.md`, `lat.md/events-markets.md`, `lat.md/scoring.md`,
  `lat.md/invariants.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`,
  `lat.md/tools.md`, `lat.md/tool-plumbing.md`, plus root `README.md` context.
- Read current source: `src/farmbench/engine/markets.ts` (constants, `FuturesPosition`,
  `futuresQuoteCents`, `futuresMarkPriceCents`, `postExchangeFee`), 
  `src/farmbench/engine/market-system.ts` (night ordering, `futuresSettlementEntries`,
  `futuresMaintenanceFloorCents`, `depositFuturesMargin`, `enforceFuturesMaintenance`,
  `markFuturesToMarket`, `settleExpiredFutures`, `futuresMarginAssetCents`),
  `src/farmbench/tools/registry/markets.ts` (`buy_futures`, `close_position`,
  `deposit_futures_margin`), `src/farmbench/tools/registry/quotes.ts`
  (`get_futures_curve`, `get_futures_positions`), `src/farmbench/engine/observe-views.ts`,
  `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/reputation.ts`,
  `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/scoring.ts` (margin
  bucket), `src/farmbench/engine/ledger.ts` (margin account).
- Cross-checked the prompt's post-remediation notes: FUT-01 (standing-aware readout floor)
  is present in `get_futures_positions`; FUT-02 (cross-year expiry in `namedDeadlines`) is
  present; FUT-03 (underscore aliases) is a single-sourced alias block.

## What was not run

Per the batch rules and the source-only contract:

- No test suite or check chain (`bun test`, `vitest`, `check-all`, `lat check`) was run.
- No dispatcher probe, app run, or live model provider was used.
- No fixed-seed 365-day season was executed; there is no runtime evidence in this audit.
- No source, test, catalog, configuration or `lat.md/` file was modified.

## Evidence classes used

- **source-verified**: read directly from current `src/` (all findings and stage claims).
- **committed-artifact**: none used for this entity; no futures-specific artifact exists in
  `docs/reference`.
- **runtime-probed**: none (not re-probed).
- **historical**: prior audit IDs FUT-01..03 referenced only for cross-checking, not as
  current status.

## Environment

- No Input/output (EIO) errors were encountered; every path read succeeded.
- `rg` is not installed in this environment; the built-in search and `grep` were used
  instead. This does not affect the audit.

## Limits

- Source-derived arithmetic can prove an impossibility or an imbalance; it cannot prove a
  dispatcher path succeeds. No runtime success is claimed.
- The duplicate-id finding (FUT-04) is established from the id construction and the
  once-key/uniqueness consumers, not from a live open/close/open sequence.
- Economic viability is not established: no run, no futures-specific baseline, and generic
  reference profitability would not establish entity profitability.
