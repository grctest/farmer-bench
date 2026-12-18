# Gate 9 — Settled and durable

**Required proof:** ledger, receivables, liabilities and NAV post once and survive snapshots, replay and year rollover.

**Verdict: Fully functional** for the sampled settlement paths (source-verified).

## Trace tuple

| Trace element | Evidence |
|---|---|
| Public tool/action and schema | any money-moving tool: `sell_spot`, `settle_elevator`, `borrow_operating_line`, `pay_estimated_tax`, `file_tax_return`, `close_period`, `repair_machine`, `dispose_refused_lot` |
| Registration and availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` · `#availableToolsForState` |
| Handler | `src/farmbench/tools/registry/finance.ts#financeToolEntries` · `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` · `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` |
| Engine mutation | `src/farmbench/engine/ledger.ts#postLedgerEntry` (balanced posting, monotonic `POST-<seq>` ids), `#postOnceKeyedLedgerEntry`, `#payOrAccrue`, `#postCappedLiabilityOnce` |
| Scheduler/Night caller | `src/farmbench/engine/finance-system.ts#createFinanceSystem` runs the fixed Night subsystem order; `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation` books payables |
| Persisted state | `LedgerState.postings` with optional `onceKey`, `nextPostingSequence`; `FinanceState.cashCents`, `debtCents`, `termLoans`, `defaultedLoanId`, `mandatoryPaymentFailure` |
| Observation/alert | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (payables, premiums, lease rent, tax installments), `src/farmbench/engine/scoring.ts#forcedWindowDeadline` |
| Recovery action | borrow/pay/refinance tools; `pay_off_lien`, `release_lien` |
| Buyer/disposal gate | n/a |
| Ledger/NAV settlement | `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`, `#bankruptcyReason`; `src/farmbench/engine/state/nav.ts#navFor`, `#terminalNavCents` |
| Exact source symbol | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`, `#bankruptcyReason`; `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`, `#parseSnapshotRow` |
| Evidence class | source-verified |

## Durability evidence

- One posting authority: `postLedgerEntry` checks the closed-period watermark before the once-key short-circuit, validates entries, rejects unbalanced postings, and asserts the resulting ledger balances (`src/farmbench/engine/ledger.ts` lines 150-266). `#assertLedgerBalanced` additionally re-derives every account row from the journal and rejects duplicate once keys (lines 438-514).
- Retry safety: a once-keyed post returns the ledger unchanged, so a duplicate hook cannot double-post (`#postOnceKeyedLedgerEntry` lines 283-297).
- Cross-checked against finance state: `assertSummaryInvariants` requires `accountBalanceCents(ledger,'cash') === finance.cashCents` on every tick (`src/farmbench/engine/state/invariants.ts` lines 247-252), and the full hub ties `term_loan` to the sum of `finance.termLoans[].balanceCents` (lines 1262-1270).
- Snapshot durability: `writeSnapshotImpl` stores one canonical serialization and its SHA-256, deduplicating `(run_id, tick, state_hash)`; `parseSnapshotRow` recomputes the digest and runs the invariant hub before returning state (`src/farmbench/persistence/snapshot-storage.ts` lines 62-107, 338-360). Ledger and event rows carry per-row hashes verified on read (`#parseHashedRow`, lines 238-294).
- NAV is one policy: `scoreFarmRun` computes both bases at opening and terminal, forces the forced basis for a bankrupt terminal state even if the caller says `completed`, and returns both in `terminalBases` (`src/farmbench/engine/scoring.ts` lines 1291-1367). `SCORING_POLICY_HASH` pins every score-affecting input (lines 1110-1132).
- Bankruptcy is state-derived, not caller-derived: `bankruptcyReason` reads `defaultedLoanId`, `mandatoryPaymentFailure`, `insolventDays`, cash/debt counters (lines 1788-1806).

## Residual note (not a finding)

The waste-spill Night path increments its persisted `funds` counter after `postLedgerEntry`; if a state repair ever dropped the funds counter while keeping the ledger once key, the accrual would be recorded as posted without a new posting. The per-tick stamp and the once key share one coordinate, so normal replay cannot reach that state. Recorded as a hardening note, not a severity finding.
