# Findings and fixes — tax-aware farmer (current-source re-run, 2026-11-29)

Re-derived by direct reads of current source at commit `b170effb`. Each prior gap was reopened against its current symbol; prior text is retained only as **historical** leads. No fix was applied and no regression executed. Material claims are **source-verified** or **committed-artifact**; runtime is **not re-probed**.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| TAX-01 | High | 2 | No public election mutation: caller `expensingLimitCents`/`assetCostCents`/deduction aliases are validated then echoed as ignored; the election derives from recorded basis. | `src/farmbench/engine/tax.ts#validateTaxElection:153-208` (ignored at `:164,185-189`), `#taxElectionState:104`, `#recordedPurchaseBasisCents`; `tools/registry/finance-tax.ts:136`; `tools/registry/finance-filings.ts` | source-verified | Either add a bounded public election tool (asset class and expense-vs-depreciate choice validated against real basis) or document the what-if keys as pure validation and stop advertising election control. | An agent chooses §179 expensing for one purchase and MACRS for another; tax due changes within published caps. | All what-if inputs are ignored and tax due is identical for any election (current behavior). |
| TAX-02 | Medium | 4 | `taxAuditNight` flags only `filed.incomeCents < measuredCents * 0.7`, ignoring deductions and basis even though `file_tax_return` assesses unsupported deductions. | `src/farmbench/engine/finance/tax-audit-night.ts:55-73`; `engine/tax.ts#postUnderpaymentPenalty`; `tools/registry/finance-tax.ts:136` | source-verified | Recompute the supported-deduction ceiling at Night from `taxElectionState` and assess back tax when filed deductions exceed it, with a once-per-year marker. | An inflated deduction on an otherwise honest return triggers a Night penalty. | Only underreported income triggers an audit; inflated deductions pass (current behavior). |

## Re-statused prior findings

- **TAX-05 — RESOLVED (source-verified + committed-artifact).** The prior High "no tax-efficiency counterfactual lane; no tax id in `V6_PERSONA_LENSES`" no longer reproduces. `src/farmbench/validity/persona-lanes.ts:41,91` declares `v6-tax-aware-farmer`; `runner/lifecycle-drivers-environmental.ts:1746` spreads it; `runner/scenario-library.ts:847-853` runs it; `lat.md/v6-remediation.md:19-23` documents it. Caveat (not a finding): the lane is `proxy:true`, injects a fixed-value `CF-PERSONA-LOT`, runs only `end_phase`, and is 90 days (`persona-lanes.ts:20,131,146`); it does not price filing timing or §179 elections.
- **TAX-01 — STILL OPEN (source-verified).** `validateTaxElection:153` still pushes every caller election key to `ignoredArgs`.
- **TAX-02 — STILL OPEN (source-verified).** `tax-audit-night.ts:55-73` still checks only income underreporting.
- **TAX-03/04 — CLOSED (re-verified).** Statement tools and disposal-gain posting are live.

## Now-fixed / re-verified items

- **TAX-03 — FIXED (source-verified).** `close_period`, `get_balance_sheet`, `get_cash_flow_statement` are registered at `tools/registry/finance-tax.ts:308,366,385` with engine callers in `ledger.ts`/`financial-report.ts`.
- **TAX-04 — FIXED (source-verified).** `applyPendingAssetSaleGains` (`engine/tax.ts`) posts machine/structure disposal gains with basis and once-per-year markers; `landSaleGainCents`/`postLandSaleGain` cover land.
- **Basis recording — FIXED (source-verified).** `buyMachine` → `recordPurchaseBasis` and `postTaxDepreciationNight` are live; a rejected purchase leaves no basis residue.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 0 |
