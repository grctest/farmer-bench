# Stage 3 - Capital timing (purchases, basis, prepaid caps)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `buy_machine`, `sell_machine`, `sell_structure`, `buy_land`, `sell_land`, `order_input` each registered once. |
| Reachable | pass | Requires cash/credit and capacity. |
| Executed | pass | `src/farmbench/engine/equipment-acquisition.ts:60` records purchase basis through `src/farmbench/engine/tax.ts#recordPurchaseBasis`; `postTaxDepreciationNight` runs at Night (`financial-lifecycle.ts:394`). |
| Effective | pass | Recorded basis drives expensing/depreciation; prepaid input caps come from `prepaidInputCapCents`; `applyPendingAssetSaleGains` (line 395) posts machine/structure and land gains. |
| Observable / recoverable | pass | Rejected purchases leave no basis marker or ledger residue (validation precedes posting). |
| Settled / durable | pass | Basis markers and ledger survive ticks and years. |
| Repeatable / economical | pass | Multiple purchases per year. |

## Trace

- Tools as above.
- Registration: machinery, structures, leases, inputs.
- Engine: `recordPurchaseBasis`, `postTaxDepreciationNight`, `applyPendingAssetSaleGains`, `section179DeductionCents`, `bonusDepreciationPct`, `macrsLifeYears`, `prepaidInputCapCents`.
- Night caller: `advanceFinancialLifecycles`.
- Persisted state: purchase basis in ledger markers.
- Observation/alert: tax forms.
- Ledger/NAV: capital debit, depreciation expense.
- Exact symbols as above.

## Notes

No defect found; basis recording is live (resolved TAX-04/Tax-03 context).
