# Findings and fixes — tax-aware farmer

**Re-run metadata:** Re-derived by direct reads of current source at commit `b22a8a34` (2026-11-28). The prior v6 folder was committed at `265dcc16` (2026-11-27); every claimed gap was re-opened against current symbols. Prior text is retained only as **historical** lead material. No fix was applied during the audit; regression scenarios are **proposed, not executed**. Every claim is **source-verified** or **committed-artifact**; runtime behavior is **not re-probed**.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| TAX-01 | High | 2 | No public election mutation: caller `expensingLimitCents`/`assetCostCents`/deduction aliases are validated then echoed as ignored; the election is derived from recorded basis (source-verified). | src/farmbench/engine/tax.ts#validateTaxElection:153-208, #taxElectionState:105, #recordedPurchaseBasisCents:67; src/farmbench/tools/registry/finance-tax.ts:136; src/farmbench/tools/registry/finance-filings.ts:82 | source-verified | Either add a bounded public election tool (asset class and expense-vs-depreciate choice validated against real basis) or document the what-if keys as pure validation and stop advertising election control. | An agent chooses §179 expensing for one purchase and MACRS for another; tax due changes within published caps. | All what-if inputs are ignored and tax due is identical for any election (current behavior). |
| TAX-05 | High (design) | 7 | No tax-efficiency counterfactual lane; no tax id in `V6_PERSONA_LENSES` and the committed reference leaves seed 1 unprofitable (source-verified + committed-artifact). | src/farmbench/runner/lifecycle-drivers-environmental.ts:1589; src/farmbench/engine/scoring.ts#computeNav:757 | committed-artifact + source-verified | Add a lane comparing timely estimated payments + §179-eligible purchases against naive filing on a profitable seed; once an election mutation exists use `proxy:false`, otherwise price only the purchase-timing seam with `proxy:true`. | Timely-tax arm has higher terminal NAV and lower penalties than the naive arm. | Both arms settle identically because elections are validation-only (guards TAX-01). |
| TAX-02 | Medium | 4 | `taxAuditNight` flags only `filed.incomeCents < measuredCents * 0.7`, ignoring deductions and basis even though `file_tax_return` assesses unsupported deductions (source-verified). | src/farmbench/engine/finance/tax-audit-night.ts:55-60; src/farmbench/engine/tax.ts#postUnderpaymentPenalty:613; src/farmbench/tools/registry/finance-tax.ts:136 | source-verified | Recompute the supported-deduction ceiling at Night from `taxElectionState` and assess back tax when filed deductions exceed it, with a once-per-year marker. | An inflated deduction on an otherwise honest return triggers a Night penalty. | Only underreported income triggers an audit; inflated deductions pass (current behavior). |

## Re-statused prior findings

- TAX-01 — STILL OPEN (source-verified). `validateTaxElection:153` still pushes every caller election key to `ignoredArgs`.
- TAX-05 — STILL OPEN (source-verified + committed-artifact). No tax lane in `V6_PERSONA_LENSES` after the 2026-11-28 commits.
- TAX-02 — STILL OPEN (source-verified). `tax-audit-night.ts:55-60` still checks only income underreporting.
- TAX-03/04 — CLOSED (re-verified). Statement tools and disposal-gain posting are live.

## Now-fixed / re-verified items

- **TAX-03 — FIXED (re-verified, source-verified).** `close_period`, `get_balance_sheet`, `get_cash_flow_statement` are registered at `src/farmbench/tools/registry/finance-tax.ts:308,365,384` with engine callers in `ledger.ts`/`financial-report.ts`.
- **TAX-04 — FIXED (re-verified, source-verified).** `applyPendingAssetSaleGains` (`src/farmbench/engine/tax.ts:912`) posts machine/structure disposal gains with basis and once-per-year markers; `landSaleGainCents`/`postLandSaleGain` cover land.
- **Basis recording — FIXED (re-verified, source-verified).** `buyMachine` → `recordPurchaseBasis` (`equipment-acquisition.ts:65`, caller `tools/registry/machinery.ts:1302`) and `postTaxDepreciationNight` live in `financial-lifecycle.ts:393-394`; a rejected purchase leaves no basis residue.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 1 |
| Low | 0 |
