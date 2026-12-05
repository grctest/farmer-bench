# 51.6 Year-end — functional tools exist (TAX-03 resolved), close semantics partial

| Tool | Registration/phase | Handler | Mutation | Night/period caller | Persisted | Observation | Ledger/NAV | File:symbol | Gate |
|---|---|---|---|---|---|---|---|---|---|
| `get_financial_report` `*` | observe `:644` | `buildFinancialReport` over range | none | n/a | — | P&L by account/month | read | `observe.ts:644`; `financial-report.ts:76` | ✓ |
| `close_period` `M/A/E` | finance-tax order 25 `:401` | `closePeriod` once/yr marker | income/expense→retained, then **`closed:false` restored** (`:424`) | n/a (manual) | `period_closed:<y>` marker, close postings | trial balance + balance sheet + notice | retained earnings postings | `finance-tax.ts:407-454`; `ledger.ts:502 closePeriod`, `:424 trialBalanceCents` | ~ |
| `get_balance_sheet` `*` | order 26 `:459` | `buildBalanceSheetReport`+trial balance | none | n/a | — | balance sheet | read | `finance-tax.ts:465-472`; `financial-report.ts:253 → ledger.ts:444 balanceSheetCents` | ✓ |
| `get_cash_flow_statement` `*` | order 27 `:478` | `buildCashFlowReport`+current-year `buildFinancialReport` | none | also `project_cash_flow` (`finance.ts:1049`) | — | cash in/out | read | `finance-tax.ts:484-503`; `financial-report.ts:268 → ledger.ts:473 cashFlowCents` | ✓ |

Prompt TAX-03 resolved in current source: all three tools registered with live engine callers (`close_period/get_balance_sheet/get_cash_flow_statement`, `finance-tax.ts:401-505`). `profitAndLossCents` (`ledger.ts:410`) is consumed inside `balanceSheetCents:454` (retained profit) — live, not orphaned. `buildFinancialReport` also live in observation/farm-plan.

Semantics caveat (F-TAX-07, Medium): `close_period` calls canonical `closePeriod` then immediately reopens (`postableLedger = {...ledger, closed:false}` `:424`) so next-year postings work, but the *current* year also remains postable after "close" — only the marker prevents re-close. Trial balance returned is from the closed snapshot (`:449`) while persisted ledger is open; a second close in a later year re-closes accumulated retained postings (income/expense accounts already zeroed once, so idempotent-ish). Notice id `NOTICE-PERIOD-CLOSED-<year>` is literal (no `uniqueNoticeId`) — safe only because marker guards same year.

Day-365 finance order (source-verified `finance-system.ts:171-207`): lifecycles (depreciation+gains `:393-394`) → … → taxAudit (moved after patronage on day365 `:184-186`) → … → propertyTax `:193` → … → settlement sweeps (underpayment `:140` lending-night) → covenants last. Filing itself is a daytime tool, not Night — agent must file day300–365 before extension memo.

Gate: Exposed ✓ Reachable ✓ Executed ✓ Effective ~ (reopen semantics) Observable ✓ Settled ✓ Repeatable ✓.
