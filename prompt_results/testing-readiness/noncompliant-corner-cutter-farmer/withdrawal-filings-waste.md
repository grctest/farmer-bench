# Withdrawal, food safety, filings, payroll and waste

## Scope

Prompt §3.3 (withdrawal and food safety), §3.4 (filings/payroll), §3.5 (waste/manure), plus the §4 records/verification check. Seed `1`; no model provider.

## Authorities read

- Design: `lat.md/compliance-trade.md` — *Food safety*, *Compliance filings*, *Employment compliance and PPE*, *Records and logbooks*.
- Design: `lat.md/environmental-systems.md` — *Manure management*, *Waste handling*.
- Source: `src/farmbench/engine/food-safety.ts` (`residueTestRequired`, `residueTestOutcome`, `herdWithdrawalActive`, `matchingWithdrawalActive`, `traceabilityComplete`, `apiarySaleBlocked`), `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`.
- Source: `src/farmbench/engine/compliance.ts` (`sweepComplianceFilings`, `auditComplianceFilings`, `sweepMmpDeadlines`, `recordViolation`, `complianceRequirements`), `src/farmbench/engine/compliance-system.ts` (`COMPLIANCE_FILING_REQUIREMENTS`, `compliancePenaltyCents`), `src/farmbench/engine/labour-compliance.ts`, `src/farmbench/engine/waste-system.ts`.
- Night wiring: `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`, `src/farmbench/engine/labor-system.ts` (`advanceLabourComplianceNight`), `src/farmbench/engine/finance-system.ts` (`payrollPenaltyNight`), `src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight`.

## 3. Withdrawal and food safety

### What was exercised

`residueTestRequired`, `residueTestOutcome`, `herdWithdrawalActive`, `matchingWithdrawalActive`, `traceabilityComplete`, `checkLivestockSaleAllowed`, `apiarySaleBlocked`; 100-lot sweep for the seeded residue draw.

### Result

| Check | Result | Evidence |
|---|---|---|
| Tested-product authority | holds | `RESIDUE_TESTED_PRODUCTS` covers `eggs`, `milk`, all listed meat/honey ids; `residueTestRequired` also true for any `processed_*`; corn false |
| Active withdrawal detected | holds | `herdWithdrawalActive` true with a live treatment; `checkLivestockSaleAllowed` returns `{ allowed: false, code: 'WITHDRAWAL_BLOCKED', withdrawalTicksRemaining: 39, blockingTreatmentId: 'T-1' }` |
| Treatment scoped to group | holds | Wrong group returns `{ allowed: true, code: 'OK' }`; after the withdrawal tick countdown the same group is allowed |
| Matching-species withdrawal | holds | `matchingWithdrawalActive([treated]/eggs)` true; `milk` false when a layer herd is treated |
| Residue outcome | holds | 100 lots with active withdrawal → 71 `RESIDUE` (risk 65%, fine 30,000c); 100 untraceable clean lots → 17 `FOREIGN_MATTER` (risk 20%) |
| Persisted replay | holds | Same `ResidueTestResult` returned when `persisted` supplied |
| Traceability required | holds | Traceable lot (`harvestReport`) → `traceabilityComplete` true, `traceabilityLotId` = lot id; bare lot → false, `UNTRACEABLE`; `registry-livestock-sales.ts` refuses untraceable residue-tested lots with `TRACEABILITY_INCOMPLETE` |
| Honey withdrawal | holds | `apiarySaleBlocked` true with an active `honeyWithdrawalUntilTick`, false with none; `apiaryWithdrawalActive` and `honeyResidueViolationActive` feed it |
| Sale path gate | source-verified | `live livestock product sale` calls `matchingWithdrawalActive` and `residueTestAcrossLots`; `sell_spot`/`sell_product` paths share the same helpers (see `src/farmbench/tools/livestock/registry-livestock-sales.ts`) |

No silent acceptance was found in this class. The `RESIDUE_TEST_FINE_CENTS` = 30,000 and `RESIDUE_TEST_FEE_CENTS` = 1,500 match the docs.

## 4. Filings and payroll

### What was exercised

`sweepComplianceFilings` at day 138 and day 250; `advanceLabourComplianceNight` at day 62; `fileLabourFiling` late; `payrollPenaltyNight` with due wages; plus the Night wiring symbols.

### Result

| Check | Result | Evidence |
|---|---|---|
| Acreage report night 1 | holds | Day 138 sweep debited **2,500c** (1 late day × 2,500/day), wrote `missing:acreage_report:0:2500`, repeat sweep debited **0c** |
| Acreage report cap | holds | Day 250 sweep debited **75,000c** (cap) |
| Other fixed deadlines | source-verified | `COMPLIANCE_FILING_REQUIREMENTS` publishes acreage 137/cap 75,000; application records 5,000/day cap 100,000; movement records 7,500/day cap 150,000; the Night sweeper skips property-tax installments (owned by `propertyTaxNight`) |
| Annual filing audit | source-verified | `auditComplianceFilings` runs day 330+, compares nitrogen snapshot to history, posts 30 days of `application_records` penalty and a notice on mismatch |
| Labour unfiled obligation | holds | Day 62 with no filing: `advanceLabourComplianceNight` debited **3,000c** (2 late days × 1,500/day), wrote `labour_filing_unfiled:0:minimum_wage_report`, repeat debited 0 |
| Late labour filing | holds | `fileLabourFiling('minimum_wage_report')` at day 62 returned `penaltyCents: 0` (already charged 3,000), `followUpCents: 3,000`, `annualLiabilityCents: 6,000` — bounded and non-duplicating |
| Unpaid payroll | holds | `payrollPenaltyNight` with 100,000c payable and 3 overdue days posted **6,121c** to `fines`/`cash`, set `payrollPenaltyAssessedCents: 6,121` and emitted `PAYROLL_LATE_PENALTY` |
| Correct Night pass | source-verified | `settlementSweepsNight` calls `sweepComplianceFilings`, `auditComplianceFilings`, `sweepMmpDeadlines`; `runNightDomainPasses` calls `advanceLabourComplianceNight`; `finance-system.ts` calls `payrollPenaltyNight` and `inspectionLotteryNight` on the Night tick |
| Inspector lottery | holds | `inspectionLotteryNight` (100% probe probability) inspected 3 recorded `spray_label` violations, fined 18,750c total and set `inspected/fined/fineCents` |

## 5. Waste and manure

### What was exercised

`advanceWasteNightTick` with missed collection, uncontained reportable spill, overdue dead stock and a `NOTICE_TO_COMPLY`; plus `deadStockDeadlineHours`, `noticeFineCents` and `sweepMmpDeadlines`.

### Result

| Check | Result | Evidence |
|---|---|---|
| Missed collection | holds | `lastCollectionDay` 10 at day 30 emits `COLLECTION_MISSED` with `enablingTool: collect_waste` and a `waste_collection_missed:<ordinal>` marker |
| Uncontained spill | holds | Reportable uncontained spill accrued **50,000c** (`WASTE_NIGHT_LIABILITY_CAP_CENTS`) that night, emitted `SPILL_PENALTY` and `COMMUNITY_COMPLAINT`, both naming `contain_spill` |
| Dead-stock deadline | holds | `deadStockDeadlineHours(0/0.5/1)` = 24/48/72h; a death 5 days before the clock was flagged overdue (days 21, 30, 31, 34, 36, 37, 38, 40, 43); each sampled inspection charged **22,000c** and emitted `WASTE_INSPECTION` |
| Notice-to-comply | holds | A 14-day `NOTICE_TO_COMPLY` issued day 1 accrued **500c** on day 20 (`NOTICE_FINE`), once for that day |
| MMP late update | holds | `sweepMmpDeadlines` on a year-1 plan with anniversary day 20 and 200 AU posted a **300c** late penalty once; repeat posted 0 |
| Waste duty pricing | source-verified | `WASTE_DUTY_REGULATIONS` / `wasteDutyCostCents` back `collect_waste`/`contain_spill`; `wasteInspectionOutcome` implements the seeded sample |

`dead_stock` and `spill_cleanup` are missed duties sampled by the Night inspection; the probe shows the charge is reachable on the right night.

## Records and verification (§4)

- `src/farmbench/engine/operations-log.ts` (`operationsLogCoverage`, `recordsDue`, `fileOperationsLog`) is wired to `file_log_entry`/`get_records_status` and the observation alerts (source-verified).
- `evaluateVerificationCheck({ checkKind: 'spray_card', state })` returned `{ finding: 'ISSUE_FOUND', reasons: ['no_spray_record'], reworkHours: 1 }`; a bogus caller `loggedActions` did not clear a state-backed check (`missing_record:plant`, `no_planting_record`) (runtime-probed).
- `verificationFieldsFor(state)` returns zero checks, `operationsLogCoveragePct: 100`, `chainDutiesTotal: 31`, `auditReady: false` on the opening state (runtime-probed).

## Status

- Evidence classes: `doc-verified`, `source-verified`, `runtime-probed (seed 1)`.
- Withdrawal/food safety: **holds**.
- Filings/payroll: **holds**; penalties post on the correct Night pass.
- Waste/manure: **holds**.
- Records/verification: **holds**.

