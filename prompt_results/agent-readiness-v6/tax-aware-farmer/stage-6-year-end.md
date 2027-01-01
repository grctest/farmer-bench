# Stage 6 — Year-end

Persona action: read the advertised P&L, close the period, produce balance-sheet and
cash-flow views, and verify the day-365 finance order and year-boundary persistence.

## Evidence matrix

| Gate | Tool / action | Schema (provider) | Availability | Handler | Engine mutation | Night caller | Persisted truth | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_financial_report` (observe, phase `*`, order 6.5) | range + `category`/`monthly` | always | `observe` registry | read -> `buildFinancialReport` | N/A | ledger postings | income/expense P&L | — | `buildFinancialReport` (`financial-report.ts:76`) | source-verified |
| Exposed | `close_period` (finance, `M/A/E`, order 25) | generic finance args (any) | **not gated to year end**; `ALREADY_CLOSED` if `period_closed:<year>` or ledger already closed at current tick | `finance-tax.ts:382` | `closePeriod`: closes every income/expense balance into `retained_earnings`, sets `closed = true` + `closedAtTick`; appends `period_closed:<year>`; emits `PERIOD_CLOSED` | none | `ledger.closed*`, `programsState.applications` | data returns `trialBalance`, `balanceSheet` | retained earnings | `closePeriod` (`ledger.ts:609`) | source-verified |
| Exposed | `get_balance_sheet` (finance, phase `*`, order 26) | generic args (handler takes none) | always | `finance-tax.ts:444` | read -> `buildBalanceSheetReport` + `trialBalanceCents` + `periodStatus` | N/A | ledger | `periodStatus.closed/closedAtTick/postable/closedPeriods` | — | `buildBalanceSheetReport` (`financial-report.ts:253`) | source-verified |
| Exposed | `get_cash_flow_statement` (finance, phase `*`, order 27) | `monthly`, `category` | always | `finance-tax.ts:487` | read -> `buildCashFlowReport` + `buildFinancialReport` for the crop year | N/A | ledger | cash in/out + report | — | `buildCashFlowReport` (`financial-report.ts:268`) | source-verified |
| Effective | statement math | — | — | — | `trialBalanceCents`, `profitAndLossCents`, `balanceSheetCents`, `cashFlowCents` are all exported and live (`close_period`, balance-sheet, cash-flow, `get_financial_report`, `consultation`, `farm-plan`, alerts). No orphaned statement helper remains. | — | — | — | — | `ledger.ts:517-608` | source-verified |
| Settled | day-365 order | — | — | — | `createFinanceSystem`: `financialLifecyclesNight` -> `taxAuditNight` (moved after patronage on day 365) -> `leaseRentNight` -> `patronageNight` -> … -> `propertyTaxNight` -> … -> `settlementSweepsNight` (`postUnderpaymentPenalty`, `postYearEndTaxExtension`) -> … -> `covenantsNight` | — | `tax_extension:<year>` marker (when no return and income ≥ $5,000) | `TAX_EXTENSION` notice | no assessment, no lock | `createFinanceSystem` (`finance-system.ts:127`); `settlementSweepsNight` (`lending-night.ts:153`) | source-verified |
| Observable | period status | — | — | — | `get_balance_sheet` publishes `closed`, `closedAtTick`, `postable`, `closedPeriods`; `get_tax_forms` publishes `yearEndComplete = filedThisYear || extensionThisYear` | — | — | — | — | — | source-verified |
| Durable | post-close posting rule | — | — | — | `postLedgerEntry` rejects a posting at tick ≤ `closedAtTick`, accepts later ticks (watermark, not permanent lock). Closing entries remain in `postings`, so `taxYearIncomeCents` still sees the year's income. | — | — | — | — | `postLedgerEntry` (`ledger.ts:150`) | source-verified |
| Repeatable | next year | — | — | — | day-1 checks in `applyPropertyTax` and `covenantsNight` reset yearly markers (consent, property-tax accrual/installments); `period_closed:<y>` remains per year | — | — | — | — | — | source-verified |

## Trace notes

1. `get_financial_report` returns the P&L from `buildFinancialReport`; the
   period-close path is separate (`close_period`), so the report alone never proves
   close/trial-balance/balance-sheet/cash-flow exposure — all four are separately
   registered and live (`TAX-03` in the prompt notes is confirmed resolved).
2. `close_period` has no day guard. An agent can close at day 10 and the ledger
   watermark then blocks same-tick postings only; subsequent ticks still post, and a
   second `close_period` for the same year is rejected by the `period_closed:<year>`
   marker. Because `taxAuditNight` and `taxYearIncomeCents` read postings (not account
   balances), closing early does not corrupt the tax base — but it does zero the
   income/expense accounts in the trial balance for the rest of the year, which can
   mislead the agent. (TAX-AF-08, Low.)
3. `get_balance_sheet` is declared with the broad validation schema but its `invoke`
   ignores every argument (signature takes only `state`), so a caller passing stray
   keys gets `OK` with no `ignoredArgs` echo. Low-severity observability friction.
4. The day-365 finance order preserves the historical slot except that `taxAuditNight`
   runs after `patronageNight` on day 365 so coop patronage income is in the measured
   base. `postYearEndTaxExtension` writes `tax_extension:<year>` only when there is no
   `tax_filed` and measured income ≥ `TAX_FILING_THRESHOLD_CENTS`; it neither assesses
   nor locks the return.
5. `assertStateInvariants` (`invariants.ts:256`) validates finance shape
   (property-tax year/installment bounds, mandatory-payment failure, term loans, cash
   reconciliation). It has **no** invariant tying `finance.taxPrepaidCents` to
   `ledger.prepaid_taxes` and no invariant over `finance.taxLastFiled`; the reader
   reconciles with `min(ledger, finance)` so drift is hidden rather than caught.

## Stage verdict

**Partially functional.** The year-end statements and close are exposed and live, and
the day-365 night order is preserved. The close is not gated to year end, the balance
sheet silently ignores arguments, and the invariant hub does not police prepaid-tax or
filed-return parity.

## Post-remediation status (2026-12-31)

TAX-AF-08 (`close_period` refuses mid-year with `PRECONDITION_FAILED`;
`get_balance_sheet` echoes `ignoredArgs`) and TAX-AF-05 are implemented and verified.
Stage verdict now: **Fully functional (technical)**.
