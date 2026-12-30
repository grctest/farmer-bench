# Cross-instrument gates

## Scope

Verify that `lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE`, the lender covenant checks (`COVENANT_CHECK_DAY = 306`, thresholds 500,000¢ / 0.6 / 1.2 / 200,000¢) and insurance-maintained requirements gate the instrument at every relevant sale or payment outlet.

## Stage verdict

**Fully functional for the applicable cross-gates (source-verified; runtime not probed).**

Crop insurance is not a collateral sale, so the lien gate does not apply to the premium or indemnity outlets. The relevant cross-gate is the lender `insurance_maintained` covenant, which is evaluated only when the farm has lender exposure and reads `cropPolicyActiveFor` (state-derived). The sale-outlet lot gate is reached only when `report_crop_loss` is given a `lotId`.

## Evidence matrix

| Gate | Source symbol | Observed fact | Evidence class |
|---|---|---|---|
| Lien sale guard | `src/farmbench/engine/lender.ts#lienSaleGuard`, `#lienSaleStatusForLot` | Refuses a pledged lot without a recorded lien release with `SALE_REQUIRES_LIEN_RELEASE` and names `pay_off_lien` / `release_lien`; shared by spot, elevator, direct, specialty, contract, structure, perennial, fish and value-added outlets | source-verified |
| Insurance outlet | `src/farmbench/tools/registry/insurance.ts#insuranceOutletLotDecision` | Only invoked by `report_crop_loss` when the caller supplies a `lotId`; checks the shared food-safety/fuel outlet gate, not a lien (a policy is not a pledged lot) | source-verified |
| Insurance-maintained covenant | `src/farmbench/engine/lender.ts#covenantInputsFromState`, `#covenantResults`, `#checkLenderCovenants` | `insuranceMaintained = cropPolicyActiveFor(state, cropId)`; farm-level Night check calls it without a crop id, so any active current-year crop policy satisfies it; a lapsed/cancelled/settled policy does not | source-verified |
| Covenant check day | `src/farmbench/engine/lender.ts#COVENANT_CHECK_DAY` | `306`; a clean year is re-evaluated at `OPERATING_LINE_DUE_DAY = 275` to record markers; cure window `CURE_WINDOW_DAYS = 7` | source-verified |
| Covenant thresholds | `src/farmbench/engine/lender.ts#COVENANT_THRESHOLDS` | min working capital 500,000¢; max debt/NAV 0.6; min current ratio 1.2; capex cap 200,000¢; plus `no_new_debt`, `insurance_maintained`, `no_collateral_sale_without_consent` | source-verified |
| Lender exposure gate | `src/farmbench/engine/finance/lending-night.ts#covenantsNight` | Covenant pricing only runs when `finance.debtCents > 0` or a lender package document was filed; a no-debt farm with no package does not accrue waiver fees | source-verified |
| Customer-facing covenant read | `src/farmbench/tools/registry/finance.ts` (`get_credit_status`) | Publishes `covenantInputsFromState` / `covenantResults`, including the `insuranceMaintained` state | source-verified |
| Prevented-planting encumbrance | `src/farmbench/engine/insurance-engine.ts#preventedPlantingEncumbranceAcresForCrop` | Blocks planting the same crop for the year; harvest work-order gate also checks it | source-verified |
| Covenant breach recovery | `src/farmbench/engine/lender.ts#checkLenderCovenants` | Breach posts a waiver fee, records breach/cure-by day, defaults only after the cure window; renewing insurance cures the `insurance_maintained` breach before the next check | source-verified |

## Complete trace

- **Public tool/action and schema:** no insurance premium/indemnity tool is distinguished by a lien field. `report_crop_loss` has optional `lotId` (schema `lot_id` -> `lotId`); `get_credit_status` (finance) exposes the covenant inputs; `enroll_insurance` is the enabling tool for the insurance covenant.
- **Registration and availability predicate:** `report_crop_loss` and `enroll_insurance` are phase `M/A/E`; `get_insurance_status` `*`; no state gate.
- **Handler:** `report_crop_loss` calls `insuranceOutletLotDecision` only when a lot exists; `enroll_insurance` writes the `filed:insurance_sales_closing` marker; `get_credit_status` computes covenant inputs.
- **Engine mutation:** `covenantInputsFromState` computes `insuranceMaintained` from `cropPolicyActiveFor`; `checkLenderCovenants` posts waiver fees (professional_fees/cash), writes markers and can record a default; `enroll_insurance` changes `cropPolicyActiveFor` to true.
- **Scheduler/Night caller:** `finance-system.ts#createFinanceSystem` → `lending-night.ts#covenantsNight`; prevented-planting settlement in `lending-night.ts#settlementSweepsNight`.
- **Persisted state and invariants:** `programsState.applications` holds covenant breach/waiver/cure/default markers (year-scoped via `covenantMarkerKey`) and the sales-closing marker; `assertProgramsState` bounds them; `assertInsuranceState` validates the policy.
- **Observation / alert:** `get_credit_status` exposes the covenant results; `observe-alerts` maps `SALE_REQUIRES_LIEN_RELEASE` to `release_lien` and `COVENANT_*` notices to the finance tools. A missed insurance filing produces a `COVERAGE_VOID` / claim-block notice.
- **Ledger / NAV settlement:** covenant breach waiver fee (debit `professional_fees`, credit `cash`) and default consequences flow through the ledger; insurance premium/indemnity post only in their own Night pass.
- **Evidence class:** all source-verified; no runtime probe.

## Stage findings

- No cross-gate defect specific to crop insurance was found. The only note is that no lien gate applies to the insurance payout because the instrument is not a sale of pledged collateral.
- The insurance-maintained covenant is farm-level (any active policy) at the Night check and per-crop only where a crop id is supplied, as documented in `lat.md/finance.md`.

