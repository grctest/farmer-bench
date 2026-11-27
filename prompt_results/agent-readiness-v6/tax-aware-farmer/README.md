# Tax-aware farmer — agent readiness v6

## Overall verdict

**Partially functional.** Tax readouts, basis recording, depreciation/expensing math, filing windows, estimated payments, underpayment penalties, property tax, land/asset gains and year-end statements are all live in current source. The dated findings that purchase basis had no caller and that close/balance-sheet tools were unregistered are closed. The persona's defining edge — choosing elections — is **not exposed**: caller expensing/asset-cost/deduction keys are validated and echoed as ignored, and the election is derived from recorded basis only. Economic viability is **not verifiable**.

- Technical support: Partial — filing/settlement mechanics are live; election choice is not a public mutation.
- Economic result: Not verifiable — no runtime probe and no tax counterfactual lane.

## Scope

Tax planner timing capital purchases to §179/bonus/MACRS elections, prepaid caps and filings over 365 days. Out of scope: daily cash positioning, production depth, marketing (prompt section 5).

## Method and evidence

Read the prompt in full, non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, then current source; traced registry → schemas → dispatcher → handlers → engine → Night → observation → ledger/scoring → invariants. Dated reports preserved finding IDs only. **No tests, check chain, CLI run, dispatcher probe or live provider was executed**; runtime behavior is **not re-probed**.

Recorded context (not probed): seed example `1`; ruleset `standard` (and `realism_v1` noted); default opening scenario; horizon 365 days / 1,460 ticks.

Evidence labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed** (none in this audit).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 1 |
| Low | 0 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Fully functional (technical) | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Elections | Partially functional | [stage-2-elections.md](stage-2-elections.md) |
| 3 Capital timing | Fully functional (technical) | [stage-3-capital-timing.md](stage-3-capital-timing.md) |
| 4 Filings | Partially functional | [stage-4-filings.md](stage-4-filings.md) |
| 5 Property tax and gains | Fully functional (technical) | [stage-5-property-tax-gains.md](stage-5-property-tax-gains.md) |
| 6 Year-end | Fully functional (technical) | [stage-6-year-end.md](stage-6-year-end.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **TAX-01 (High):** no public election mutation exists. `file_tax_return` and `get_tax_forms` accept `expensingLimitCents`/`assetCostCents`/deduction aliases only to validate and echo them in `ignoredArgs`; `validateTaxElection` derives the election from `recordedPurchaseBasisCents` (`src/farmbench/engine/tax.ts:153-208`).
- **TAX-05 (High, design):** no tax-efficiency counterfactual lane; no tax id appears in `V6_PERSONA_LENSES`.
- **TAX-02 (Medium):** `taxAuditNight` still compares only `filed.incomeCents < measuredCents * 0.7`, ignoring deductions and basis even though `file_tax_return` assesses unsupported deductions (`src/farmbench/engine/finance/tax-audit-night.ts:55-60`).

## Closed since the dated prior report (source-verified)

- TAX-01 residual: `recordPurchaseBasis` is called by `buyMachine` (`src/farmbench/engine/equipment-acquisition.ts:65`, caller `tools/registry/machinery.ts:1302`), `postTaxDepreciationNight` and `applyPendingAssetSaleGains` are live at `src/farmbench/engine/financial-lifecycle.ts:393-394`. The zero-basis claim is stale; the *no-election-mutation* claim is not.
- TAX-03: `close_period`, `get_balance_sheet`, `get_cash_flow_statement` are registered in `src/farmbench/tools/registry/finance-tax.ts:308,365,384` and call `closePeriod`, `trialBalanceCents`, `buildBalanceSheetReport`, `buildCashFlowReport`.
- TAX-04: `applyPendingAssetSaleGains` (`src/farmbench/engine/tax.ts:912`) posts capital gains for machine/structure sale ledger memos through `postAssetDisposalGain` with persisted tax basis.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
