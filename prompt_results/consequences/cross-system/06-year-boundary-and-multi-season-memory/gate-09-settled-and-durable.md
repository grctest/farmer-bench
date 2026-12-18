# Gate 9 - Settled and durable

**Verdict: Fully functional.**

Payables, receivables, fines and NAV post once across snapshot and replay, and the terminal payout uses one declared basis. No double-post or forgiven-debt path was found in the audited settlement seams.

## Trace tuple

| Item | Evidence |
|---|---|
| Public tool/action and schema | `get_insolvency_status`, `get_upcoming_obligations`, `project_cash_flow`, `get_balance_sheet`, `get_cash_flow_statement`, `close_period`, `file_tax_return`, `pay_estimated_tax` (`src/farmbench/tools/registry/finance.ts#financeToolEntries`, `finance-tax.ts#financeTaxToolEntries`); `get_nav_breakdown` (`observability.ts#observabilityToolEntries`). |
| Registration and availability predicate | `availableToolsForState`; `file_tax_return` only from `TAX_FILING_WINDOW_START_DAY` (300) and once per crop year (`lat.md/tool-catalog.md`, committed-artifact). |
| Handler | Finance tool handlers; `get_insolvency_status` publishes `bankruptcyReason` plus `terminalSettlementPayout`. |
| Engine mutation | `src/farmbench/engine/ledger.ts#postLedgerEntry` (balanced, monotonic `POST-` sequence, once-key short-circuit), `#postCappedLiabilityOnce`, `#payOrAccrue`, `#closePeriod`. |
| Scheduler/Night caller | `src/farmbench/engine/finance-system.ts#createFinanceSystem` fixed pass order; `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`, `#covenantsNight`. |
| Persisted state | `ledger.postings` (with `onceKey`), `ledger.nextPostingSequence`, `finance.cashCents`, `finance.termLoans`, `programsState.applications`/`funds`, `scheduled` items, `market.contracts`. |
| Observation/alert | `upcomingObligationItems` payable wall; `Observation.cashFlow`; high-severity finance alert when payables exceed cash. |
| Recovery action | Repay, refinance, sell, file the return, close the period. |
| Buyer/disposal gate | Lien-aware sale gate (`lienSaleStatusForLot`) keeps pledged lots from settling outside the lien. |
| Ledger/NAV settlement | `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationBreakdown`, `#terminalSettlementPayout`, `#bankruptcyReason`; `src/farmbench/engine/state/nav.ts#navFor`, `#terminalNavCents`. |
| Exact source symbols | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#closePeriod`; `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation`, `#upcomingObligationItems`; `src/farmbench/engine/credit.ts#applyOverdraftDistress`; `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`, `#parseSnapshotRow`. |
| Evidence class | source-verified. |

## Proof
- Once keys are scoped by source and crop year, so the same liability cannot post twice in a year and cannot be forgiven by the year change: `uncoveredObligationOnceKey(source, yearIndex)` = `settlement:uncovered:<source>:<yearIndex>` (`obligations-night.ts`, lines 329-338), consumed by both the application marker and the ledger once key (lines 342-389). Overdraft distress uses `OVERDRAFT_DISTRESS_FEE_MARKER_PREFIX + clock.yearIndex` (`credit.ts`, lines 721-725), charged at most once per crop year.
- Lease rent posts once per lease, year and due day, with separate once keys for the paid part and the uncovered shortfall (`obligations-night.ts`, lines 391-497).
- Replay durability: `persistLedgerAndEvents` uses per-run watermarks and content-addressed inserts, and rejects a changed payload for an already committed posting id (`snapshot-storage.ts`, lines 142-230); snapshot reads recompute the canonical hash and reject any mismatch before re-running invariants (`parseSnapshotRow`, lines 338-360).
- The terminal basis rule is single-sourced: `bankruptcyReason` is authoritative, holding is used only for a completed solvent outcome, and both bases are returned (`scoring.ts`, lines 1291-1367, 1788-1806). `terminalSettlementPayout` is the forced-liquidation settlement and reports its window, clawback and accrued liabilities explicitly (lines 1694-1759); `navFor` tags every value with its basis (`nav.ts`, lines 33-41).
- `closePeriod` is a watermark, not a destructive reset: `postLedgerEntry` accepts postings after `closedAtTick` (lines 150-168).

## Gaps
None found in the audited settlement seams. The Critical observation fault (F-06-04) does not corrupt settlement, but it can prevent a live provider run from reaching terminal settlement at all, which is recorded in gate 10.
