# Stage 1 - Orientation

Read measured income, purchase basis, §179/bonus/MACRS outputs, prepayments, property-tax
installments and filing state from the status tools, and verify the readouts share one
state-derived position.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | `get_tax_status` (`src/farmbench/tools/registry/observe.ts:1772`), `get_tax_forms` (`src/farmbench/tools/registry/finance-filings.ts:82`), `get_upcoming_obligations` (`src/farmbench/tools/registry/finance.ts:947`), `get_financial_report` (`observe.ts:634`), `get_nav_breakdown` (`src/farmbench/tools/registry/observability.ts:1409`). |
| Reachable | Pass | Read tools, no phase lock. |
| Executed | Pass | All call `stateDerivedTaxPosition` or `buildFinancialReport` (`observe.ts:1782`, `finance-filings.ts:126`, `observe-alerts.ts:861`, `observe-views.ts:3985`). |
| Effective | Partial | The position is state-derived, but its `prepaidCents` reads `prepaid_expenses`, not the estimated-tax account (TX-51-A). |
| Observable | Pass | Returns income, deductions, depreciation, expensing, taxable income, due, prepaid, balance/refund. |
| Settled | Pass | Read-only. |
| Repeatable | Pass | Pure read. |

## Trace

- Tool/schema: tax read tools.
- Handler: `stateDerivedTaxPosition` (`src/farmbench/engine/tax.ts:318`).
- Engine mutation: none.
- Scheduler/Night caller: alerts via `observe-alerts.ts:861`.
- Persisted state/invariants: reads `programsState.funds`, `ledger`, `finance`.
- Observation/alert: tax-form alert.
- Ledger/NAV: none (read).
- Source symbols: `taxElectionState` `src/farmbench/engine/tax.ts:122`,
  `stateDerivedTaxPosition` `src/farmbench/engine/tax.ts:318`.
- Evidence class: source-verified.

## Finding

- **TX-51-A (Medium)** - the tax-form prepaid line is drawn from the prepaid-input account.
