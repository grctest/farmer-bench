# Stage 6 — Year-end

Persona action: use `get_financial_report`'s advertised P&L view at year end and
verify whether period close, trial balance, balance sheet and cash-flow are
actually exposed with live engine callers, in the day-365 finance order.

Public tools: `get_financial_report` (`*`, observe), `get_balance_sheet` (`*`,
order 26), `get_cash_flow_statement` (`*`, order 27), `close_period` (`M/A/E`,
order 25).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_financial_report` at `observe.ts:636–645`; `close_period`/`get_balance_sheet`/`get_cash_flow_statement` at `finance-tax.ts:379–508`. All single entries, all with live handlers; no placeholder/shadow. **source-verified** |
| Reachable | PASS | `get_balance_sheet`/`get_cash_flow_statement` are `phase:'*'`; `close_period` is `M/A/E` with a once-per-year marker guard (`finance-tax.ts:391–403`), not a hidden availability predicate. **source-verified** |
| Executed | PASS | `close_period` calls `closePeriod` (`ledger.ts:609`), returns `trialBalanceCents` and `buildBalanceSheetReport`; `get_balance_sheet` calls `buildBalanceSheetReport` + `trialBalanceCents`; `get_cash_flow_statement` calls `buildCashFlowReport` + `buildFinancialReport`; `get_financial_report` → `financialReportTool` (`observe.ts:194`) → `buildFinancialReport`. **source-verified**; runtime not re-probed |
| Effective | PASS | All statement helpers derive from the same ledger journal (`ledger.ts#profitAndLossCents` 517, `#trialBalanceCents` 531, `#balanceSheetCents` 551, `#cashFlowCents` 580; `financial-report.ts#buildFinancialReport` 76, `#buildBalanceSheetReport` 253, `#buildCashFlowReport` 268). No helper is orphaned. **source-verified** |
| Observable & recoverable | PASS | `get_balance_sheet` publishes `periodStatus` with `closed`, `closedAtTick`, `postable`, `closedPeriods` (`finance-tax.ts:461–472`); a repeat close returns `ALREADY_CLOSED` (registered code) with yearIndex (`finance-tax.ts:397–403`). **source-verified** |
| Settled & durable | PASS | `closePeriod` writes a ledger `closed`/`closedAtTick` watermark; `postLedgerEntry` rejects postings at or before the watermark and permits later ticks (`ledger.ts:157–168`); the `period_closed:<year>` application marker persists in `programsState`. **source-verified** |
| Repeatable & economical | NOT VERIFIABLE | One close per crop year; multi-year replay not probed. Source shows the watermark is per-year and later-tick postings are allowed, so a second cycle is structurally supported but not executed. **source-verified / not verifiable** |

## Complete trace

| Item | Detail | Evidence class |
|---|---|---|
| Public tool / action / schema | `get_financial_report` accepts `days`, `from_day`/`fromDay`, `to_day`/`toDay`, `monthly`, `category` (`observe.ts:194–238`); `close_period`/`get_balance_sheet`/`get_cash_flow_statement` effectively no required args (`get_cash_flow_statement` accepts `monthly`/`category`) | source-verified |
| Registration / availability | `financeTaxToolEntries` orders 25/26/27; `observeToolEntries` order 6.5; spread once into `TOOL_REGISTRY`; no duplicate. **source-verified** |
| Handler | `close_period` marker guard → `closePeriod` → `trialBalanceCents` + `buildBalanceSheetReport`; read handlers build the same reports from `state.ledger` | source-verified |
| Engine mutation | Only `close_period` mutates: ledger close watermark + `period_closed:<year>` marker + `PERIOD_CLOSED` notice. No money posting at close itself. **source-verified** |
| Scheduler / Night caller | Year-end finance order in `createFinanceSystem`: `taxAuditNight` after patronage on day 365 (`finance-system.ts:158–172`), then obligations, `settlementSweepsNight` (postUnderpaymentPenalty, postYearEndTaxExtension) at 183, `covenantsNight` last at 192. Close is agent-invoked, not automatic. **source-verified** |
| Persisted state & invariants | `ledger.closed`, `closedAtTick`; `programsState.applications` `period_closed:<year>`; `assertStateInvariants` (`state/invariants.ts:127`) validates ledger/clock consistency | source-verified |
| Observation | `get_balance_sheet` period status; `get_financial_report` P&L categories; `get_cash_flow_statement` cash in/out | source-verified |
| Ledger / NAV settlement | P&L/balance/cash reports read the single journal; NAV scoring reads the same account balances (`scoring.ts:812–814, 836–837`) | source-verified |
| Exact symbols | `ledger.ts#closePeriod` 609 / `#trialBalanceCents` 531 / `#balanceSheetCents` 551 / `#cashFlowCents` 580 / `#profitAndLossCents` 517; `financial-report.ts#buildFinancialReport` 76 / `#buildBalanceSheetReport` 253 / `#buildCashFlowReport` 268; `finance-tax.ts#close_period` 382 / `#get_balance_sheet` 443 / `#get_cash_flow_statement` 481; `finance-system.ts#createFinanceSystem` 130 | source-verified |

## Stage verdict

**Fully functional (source-verified).** The public year-end report is backed by
real, single-source statement helpers with live callers; period close is
registered, once-guarded, durable and postable afterwards. This confirms the
prior-audit remediation noted in the prompt (TAX-03). No runtime probe was run,
so no claim about a specific day-365 dispatcher path is made.
