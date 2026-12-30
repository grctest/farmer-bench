# Gate 9 — Settled and durable

- **Verdict: Pass (source-verified).**
- **Evidence class:** source-verified.
- **Question:** do payables, receivables, fines and NAV post once across snapshots, replay and terminal payout?

## Trace tuple

| Element | Detail |
|---|---|
| Public tool/action and schema | `close_period`, `file_tax_return`, `repay_term_loan`, `repay_operating_line`, `get_upcoming_obligations`, `get_balance_sheet`, `get_cash_flow_statement`, `get_nav_breakdown`, `settle_elevator`, `sell_spot`, `sell_direct`; `end_phase`/`advance_one_day` advance the clock. |
| Registration / availability | `tools/registry/finance-tax.ts`, `tools/registry/finance.ts`, `tools/registry/markets*.ts`, `tools/registry/logistics.ts`, `tools/registry/clock.ts`. |
| Handler | Finance/tax handlers; `finance-system.ts#createFinanceSystem` Night pipeline; `marketing-contracts.ts#settleDueForwardContracts` → `#settleDueCollections` from `market-system.ts`. |
| Engine mutation | `ledger.ts#postLedgerEntry` (rejects closed-period postings at/before watermark, returns unchanged on existing onceKey), `#postOnceKeyedLedgerEntry`, `accountBalanceCents` derived; `postUncoveredObligation` per-source/year marker; `applyOverdraftDistress` annual fee marker; `settleDueCollections` removes settled scheduled item and posts cash/marketing once; `scoreFarmRun` recomputes NAV. |
| Scheduler / Night caller | `finance-system.ts` nightly order: `communityComplaintsNight` → `financialLifecyclesNight` → `structuresWearNight` → `insurance...` → payroll → tax audit → lease rent → patronage (day 365) → theft → grants → inspection → disposal → CRP → machinery lease → property tax → upkeep → status notices → interest → `settlementSweepsNight` → consultation/advice/manure/market rhythm → inventory carry → strip trials → `covenantsNight` (which calls `applyOverdraftDistress`). |
| Persisted state | `ledger`, `finance` (cash/debt/loan due fields), `scheduled` (receivables/payables with `dueYearIndex`), `programsState.applications` markers, `finance.mandatoryPaymentFailure`, `negativeCashDays`, `insolventDays`. |
| Observation / alert | `upcomingObligationItems` uses absolute `dueYearIndex*365+dueDay`; `namedDeadlines` uses `daysUntilYearDay`; `NOTICE-OVERDRAFT-DISTRESS-*`; `NOTICE-COLLECTION-*`. |
| Recovery action | `repay_term_loan`/`repay_operating_line` pay real cash once; `settle_elevator` posts realized price only (caller price args ignored). |
| Buyer / disposal gate | `lienSaleGuard` guards pledged grain sales; bankruptcy blocks further mutation via dispatcher and `endPhase` short circuit. |
| Ledger / NAV settlement | `computeNav` holding; `forcedLiquidationNav` forced; `scoreFarmRun` uses one fold per basis and bankruptcy authoritative; `terminalNavCents` via `assessNavAcrossStates`; `terminalSettlementPayout` forced-liquidation less clawback/accrued liabilities, gated by liquidation window. |
| Exact source symbols | `engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `#postOnceKeyedLedgerEntry`; `engine/finance/obligations-night.ts#postUncoveredObligation`, `#upcomingObligationItems`; `engine/credit.ts#applyOverdraftDistress`; `engine/finance/lending-night.ts#settlementSweepsNight`; `engine/marketing-contracts.ts#settleDueCollections`; `persistence/snapshot-storage.ts#writeSnapshotImpl`, `#parseSnapshotRow`; `engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#terminalSettlementPayout`, `#bankruptcyReason`; `engine/state/nav.ts#navFor`, `#terminalNavCents`; `engine/finance-system.ts#createFinanceSystem`. |

## Settlement durability checks

| Check | Result |
|---|---|
| Once-only per year for uncovered obligations | Yes — `UNCOVERED_OBLIGATION_PREFIX:<source>:<yearIndex>` + ledger once key `settlement:uncovered:<source>:<year>` |
| Once-only overdraft distress fee | Yes — `OVERDRAFT_DISTRESS_FEE_MARKER_PREFIX:<yearIndex>` + credit rating event |
| Lease rent once per installment | Yes — `settlement:lease-rent:<leaseId>:<yearIndex>:<day>` and uncovered once key |
| Collections posted once and removed | Yes — `COLLECTION:<item.id>` ledger once key; scheduled item filtered out after posting |
| Replay/snapshot integrity | `writeSnapshotImpl` canonical hash; `parseSnapshotRow` verifies hash and re-runs invariants; identical tick+hash reuses the row |
| Closed ledger | `close_period` posts once per year via application marker; `postLedgerEntry` rejects at/before watermark but accepts later ticks |
| NAV basis rule | `scoreFarmRun` resolves `bankrupt` authoritatively, returns both bases, uses holding only for `completed`, and both opening/terminal share one fold; `navFor` labels basis; `terminalSettlementPayout` is explicitly a forced-liquidation payout |
| Cross-year payable wall | `upcomingObligationItems` and `namedDeadlines` use absolute year ordinals; `daysUntilYearDay` = `(dueYearIndex - yearIndex)*365 + dueDay - day` |
| Debt forgiveness at day 365 | None found — `covenantsNight` clears only the one-year `lender_consent:new_debt` and capex funds flag, not debt, loans, payables or interest |

## Caveats

- `postUncoveredObligation` is idempotent per year, not per lifetime: the same source can post once in year 0 and again in year 1 if the obligation recurs. That is the documented annual semantics, not double-posting the same obligation.
- `terminalSettlementPayout` is intentionally forced-basis while `terminalNavCents` defaults to holding; compare like with like, or pass a non-completed outcome to `terminalNavCents`. This is basis separation, not basis mixing.
- No live-net/replay probe was run; the above is a source reading.

## Economic result

Not verifiable (no probe).
