# 07 — Service quality and gates (six documents, seven covenants, five thresholds)

Verdict: **Partially functional**. All six documents are gated by `lenderPackageStatus` and all seven covenants are evaluated by `covenantResults`/`checkLenderCovenants`; the thresholds are computed from live state. One covenant (`no_collateral_sale_without_consent`) is dead (no writer). The six documents are not discoverable from the read surface.

## Evidence matrix

| Check | Symbol / source | Result | Evidence |
|---|---|---|---|
| Documents required | `LENDER_PACKAGE_DOCUMENTS` (6): `balance_sheet`, `cash_flow_projection`, `prior_year_tax_return`, `insurance_proof`, `lease_copies`, `crop_plan` | `lenderPackageStatus` lists all missing | source-verified |
| Document evidence | `lenderDocumentEvidence` | balance sheet always available; tax return from `tax_filed:` marker (not in year 0); insurance from policies; leases from agreements; crop plan from current-year plans; cash-flow from verified accountant artifact | source-verified |
| Document names discoverable | `get_lender_status`, `file_lender_package` schema | not published | source-verified |
| Covenants listed | `LENDER_COVENANTS` (7) | yes | source-verified |
| Covenant evaluation | `covenantResults` | all 7 evaluated | source-verified |
| Thresholds from state | `covenantInputsFromState` + `COVENANT_THRESHOLDS` | working capital 500,000¢; D/NAV 0.6; current ratio 1.2; capex 200,000¢; new debt marker; insurance (`cropPolicyActiveFor`); collateral-sale marker | source-verified |
| Capex measure | `ledgerCapexThisYearCents` (debits in `equipment`, `structures`, `land` for the year) + `funds.capex_cents` (from `withCovenantCapex`) | max of both | source-verified |
| Current ratio | current assets = cash + receivables + inventory + prepaid expenses + prepaid taxes; liabilities = debt + accounts payable + taxes payable | computed | source-verified |
| D/NAV | total debt (finance.debt + term loans + accrued interest) / NAV | computed | source-verified |
| Insurance covenant | `cropPolicyActiveFor(state, undefined)` | farm-level any active policy | source-verified |
| **Dead covenant** | `COVENANT_COLLATERAL_SALE_MARKER` | no writer anywhere; `collateralSoldWithoutConsent` always false | source-verified |
| **`no_new_debt` bleed** | see stage 4 | waiver clears the input marker | source-verified |
| Threshold consequence | breach → fee + step-up + cure window | live (except dead/no_new_debt caveats) | source-verified |

## Trace

- **Public tools.** `file_lender_package` (documents + `projectionArtifactId`), `get_lender_status` (`covenants`, `covenantInputs`, `covenantBreached`, `package`, `filedDocuments`, `lineLimit`).
- **Handler.** `file_lender_package` calls `lenderDocumentEvidence` per document and `resolveProjectionArtifact` for the cash-flow projection; it refuses with `MISSING_DOCUMENT` when the projection is a bare name or unverified, and reports unresolved documents in `missingEvidence` with enabling tools.
- **Engine mutation.** Writes only year-stamped document markers + persisted limit/spread/filed day; does not toggle covenant checking (the docstrings are explicit that `checkLenderCovenants` is a separate nightly check).
- **Scheduler/Night.** `covenantsNight` → `checkLenderCovenants`; runs from day 275 (breach recording) and prices from day 306.
- **Observation/alert.** `get_lender_status` returns `covenants` with `observed`/`threshold` per covenant; `lender:covenant` deadline at day 306; `get_upcoming_obligations` includes `covenant_check`.
- **Ledger/NAV.** Waiver fee posts to `professional_fees`/`cash`.
- **Invariants.** Covenant marker years bounded by `clock.yearIndex`; cure day bounded 1..365; duplicate application strings rejected.

## Notes

- Six of the seven covenants are genuinely computed from state or markers that have writers; the seventh (`no_collateral_sale_without_consent`) is dead. A sale of pledged collateral is still hard-blocked by `lienSaleGuard`, so the dead covenant is not a bypass, just a published-but-unwired test.
- The `insurance_maintained` test is farm-level at the nightly check (any active policy), while per-crop insurance gating is applied where a sale names a crop. That matches `lat.md/finance.md`.

## Regression scenarios for the fixes

- Positive: after a fix to the dead covenant, a blocked sale (attempting to sell a pledged lot without consent) records the year-scoped marker and the day-306 check prices a `no_collateral_sale_without_consent` breach.
- Negative: an unpledged sale never sets the marker; a cured/waived year clears it.
