# Stage 2 - Plan and fees

## Intended behavior

Above 500 AU the operation owes a $250 initial filing fee plus an annual fee bounded by min/max and capped, due at the filing anniversary; there are 4-year P-Index and soil-test cadences, one soil sample per 10 acres, 5-year record retention, and a $250 construction permit at 1,000 AU ([environmental-systems#Manure management](../../lat.md/environmental-systems.md), [compliance-trade#Compliance filings](../../lat.md/compliance-trade.md)). The calibrated framework is in `MMP_CALIBRATED_FRAMEWORK` (`manure-management.ts:33-46`).

## What works now (as code, though unreachable in play)

The fee math and filing writer are fully implemented:

- `manureManagementAnnualFeeCents` applies $0.15/AU clamped to [$15, $500] (`manure-management.ts:170-183`, constants at `:13-19`).
- `mmpConstructionPermitFeeCents` charges $25,000c at >=1,000 AU (`:234-246`).
- `manureManagementAnnualFeeDueYears` computes arrears from `anniversaryDayOfCropYear` and `lastAnnualFeePaidYearIndex` (`:186-216`).
- `fileManureManagementPlan` (reached via `file_report report_type=mmp`) posts the initial fee (`MMP_INITIAL_FILING_FEE_CENTS + constructionPermitFeeQuoteCents`) or the annual due total to `professional_fees`/`cash`, records the filing, sets `anniversaryMonth`/`anniversaryDayOfCropYear`, and sets `recordsRetainedThroughYearIndex = year + 5` (`src/farmbench/tools/registry/compliance.ts:46-232`). It correctly refuses an annual update before an initial filing (`:75-84`) and an initial filing twice (`:85-94`).

## What is broken / missing now

**No reachable state ever owes a fee (F1).** With the opening at 400 AU and >500 AU economically unreachable, `mmpRequired` is false, so `initialFilingFeeQuoteCents`, `annualFeeQuoteCents`, and `constructionPermitFeeQuoteCents` are all 0 and `file_report mmp` is rejected. Probe: `file_report {report_type:'mmp', kind:'initial'}` -> `PREREQUISITE`.

**Cadence helpers are published but unenforced (F6).** The exact helpers `mmpPIndexUpdateDue` (`manure-management.ts:249-263`), `mmpSoilTestDue` (`:266-280`), `mmpSoilSamplesRequired` (`:282-288`), `mmpAnniversaryMonthDue` (`:291-303`), and `syntheticNmpThresholdEnforcementStatus` (`:306-308`) have **no callers anywhere in `src/`** outside their own module. `manureManagementStatus` echoes only the constant values (`pIndexUpdateYears`, `soilTestYears`, `soilSampleAcres`) and reports `annualUpdateEnforcement: 'unconfigured'` and `constructionPermitEnforcement: 'unconfigured'` (`:152,165`). No tool checks soil-test/P-Index freshness or sample counts, and synthetic-N enforcement is explicitly `'disabled'` (`:45-49`). The status strings `feeCollection: 'implemented_provisional_simulation_only'`, `filingWorkflow: 'simulation_recorded_unverified'`, `externalSubmission: 'not_performed'` (`:153-155`) confirm this is a provisional simulation layer, not an enforced one.

## Exact fixes

1. F1 is the prerequisite: open the scenario above 500 AU (see Stage 1) so the fee writer becomes reachable.
2. F6: call these helpers from `manureManagementStatus` to produce live `pIndexUpdateDue`, `soilTestDue`, `soilSamplesRequired`, and `anniversaryMonthDue` flags derived from the plan's stored last-update years; add a `file_report` prerequisite that blocks annual updates until samples/P-Index are current; surface the flags as alerts in `manureAlerts`. Replace the literal `'unconfigured'` enforcement markers with the computed status.
3. Keep synthetic-N enforcement disabled (correct by design, no statutory threshold) but state that explicitly in the status response rather than only in a constant.
