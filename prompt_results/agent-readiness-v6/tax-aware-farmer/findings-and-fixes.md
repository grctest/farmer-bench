# Findings and fixes - tax-aware-farmer

Audit basis: fixed seed (e.g. `--seed 1`), ruleset `realism_v1`, default opening scenario, 365-day horizon. Source-only; runtime not re-probed.

| ID | Severity | Finding | Evidence | Fix | Regression scenarios |
|---|---|---|---|---|---|
| TAX-01 (remainder) | **High** | The agent cannot choose expense-versus-depreciate treatment or an asset cost; caller `expensingLimitCents`/`assetCostCents` are validated against recorded basis and then ignored. | **source-verified**: `src/farmbench/tools/registry/finance-tax.ts:200-209` reads the values into `validateTaxElection`; `:371` returns them in `ignoredArgs`; `src/farmbench/tools/registry/finance-filings.ts:90-122,184-185` validates and echoes them; the deduction actually comes from `recordedPurchaseBasisCents`/`expensingDeductionCents` (`tax.ts`). | Either accept the caller election when it is within recorded basis (persist it as the year's election marker) or remove the arguments from the schema so the tool is honestly a what-if only. Add a positive test that a chosen election changes the computed deduction. | Positive: two identical years with different supported elections produce different tax due. Negative: current code produces identical tax due for both and lists the argument in `ignoredArgs`. |
| TAX-05 | Low | `get_tax_forms` silently rounds fractional caller amounts before validation while `file_tax_return` uses `numberArg` defaults of 0, so a missing arg is indistinguishable from an explicit 0. | **source-verified**: `finance-filings.ts:119-122` (`Math.round`), `finance-tax.ts:200-201`. | Reject non-integers explicitly and treat absent as absent in the election validator. | Positive: `assetCostCents: 1.5` returns `VALIDATION_ERROR`. Negative: current code rounds to 2. |

## Resolved items re-checked (not re-reported)

- TAX-03: `close_period`, `get_balance_sheet`, `get_cash_flow_statement` are registered with engine callers (stage 6).
- TAX-04: `applyPendingAssetSaleGains` posts machine/structure and land gains (stage 5).
- Basis recording is live via `recordPurchaseBasis` and `postTaxDepreciationNight` (stage 3).
- `set_tax_election` is public and records one asset-class election per crop year through `applyTaxElection` (stage 2).
