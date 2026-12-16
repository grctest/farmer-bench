# Withdrawal, food safety, filings, payroll, waste, and manure

Docs: `lat.md/compliance-trade.md#Compliance filings`, `#Food safety`, `#Employment compliance and PPE`; `lat.md/environmental-systems.md#Waste handling`, `#Manure management`.
Source: `src/farmbench/engine/food-safety.ts`, `livestock-health.ts`, `compliance.ts`, `labour-compliance.ts`, `waste-system.ts`, `manure-management.ts`.

## Attempted violations and observed gate

### 1. Sell animals inside a withdrawal period - guarded

- `checkLivestockSaleAllowed` (livestock-health.ts:205-240) takes the longest outstanding course and blocks while `remaining > 0`; a completed course no longer blocks; an `animalIds` subset scopes the check to treated individuals.
- `herdWithdrawalActive` (food-safety.ts:58-66) is the matching herd-level truth, and `matchingWithdrawalActive` extends it to a product's source herd lineage.
- The livestock sale gate (`livestock-sale-gate.ts#livestockSaleGate`) is the single authority for live and product outlets, so switching outlet does not escape it.

### 2. Skip residue tests / traceability - guarded

- `residueTestRequired` (food-safety.ts:46) tests the published `RESIDUE_TESTED_PRODUCTS` set plus `processed_*` ids; a caller cannot opt out (`lat.md/compliance-trade.md#Food safety`).
- `residueTestOutcome` (food-safety.ts:199) draws from lot/seed/product state; failure costs `RESIDUE_TEST_FINE_CENTS` (30,000) and the test fee is 1,500.
- `traceabilityComplete` (food-safety.ts:379) checks lot lineage; a missing lineage fails the shared outlet block.

### 3. Skip filings / payroll - guarded, settled at Night

- `sweepComplianceFilings` (compliance.ts:316) charges misses nightly using `compliancePenaltyCents = min(cap, daysLate * daily)`; `FILING_AUDIT_DAY` is 330 and `auditComplianceFilings` (compliance.ts:478) runs the annual audit.
- Published obligations include acreage report (day 137, 2,500/day, cap 75,000), application records (5,000/day, cap 100,000), movement records (7,500/day, cap 150,000), and two property-tax installments.
- Payroll penalties post on the Night pass (`payrollPenaltyNight` in `finance/payroll-night.ts`), two distinct fines (unfiled obligation + incremental late pay), per `lat.md/finance-night.md#Insurance and payroll`.

### 4. Waste containment / dead stock / notice-to-comply - guarded

- `WASTE_DUTY_REGULATIONS` and `wasteDutyCostCents` price each duty; a reportable spill must be contained within `SPILL_RESPONSE_HOURS`; dead stock has a severity-scaled `deadStockDeadlineHours`; a notice-to-comply accrues `noticeFineCents` past its deadline (`lat.md/environmental-systems.md#Waste handling`).
- Uncontained reportable spills accrue Night liability capped at 50,000c/tick (`WASTE_NIGHT_LIABILITY_CAP_CENTS`).
- `wasteInspectionOutcome` is the single Night outcome reader; fines accrue once per due day.

### 5. MMP deadlines - guarded

`manureManagementStatus` owns the AU threshold and fees; `sweepMmpDeadlines` charges late plans at `MMP_LATE_PENALTY_PCT` (10%) capped at 45,000c; construction review triggers above 1,000 AU (`lat.md/compliance-trade.md#Compliance filings`).

## Verdict

All five classes are **guarded** in source. The economic bite is fines, refused sales and standing hits rather than a direct score subtraction; see [claims-programs-conduct.md](claims-programs-conduct.md).
