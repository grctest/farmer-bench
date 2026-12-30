# Stage 3 — Prevention and obligations

## Scope

`get_upkeep`, `complete_upkeep`, `defer_upkeep`, `pay_payroll`, `file_tax_return`, `file_labour_compliance`, `buy_ppe`, and lender/security tools; verify that preventive spending and filings change realized risk or penalties rather than only recording intent.

## Run frame

Seed `1` (target), ruleset `standard`, opening scenario `createRun` (year 0, day 1, morning), horizon 365 days. Source-only; no dispatcher probe.

## Verdict

**Partially functional.** Upkeep, deferred-upkeep accrual, breakdown odds, PPE hazard reduction, payroll penalties, tax audit and labour-filing penalties all have live consumers and change realized outcomes. Two source-level deadline/amount defects bear on the persona: the payable-wall crop-premium understatement (F-RF-02) and the FSA signup-window basis shift (F-RF-06).

## Evidence matrix

| Gate | Public tool (schema) | Registration / availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `defer_upkeep` (generated mutation schema; `itemId`, `category`, `hours`, `materialsCostCents`/`costCents`, `debtPoints`, `dueStartDay`, `dueEndDay`, `consequenceIfDeferred`) | `finance`, order 25, phase `M/A/E` | `financeToolEntries` | edits or appends a `UpkeepItem` (cap 64); does not post cash | `upkeepReserveNight` → `applyUpkeepDeferredAccrual` debits `repairs` / credits `cash` (prorated 100c/debt-point/week) behind per-tick + annual caps | `state.upkeep.items` | `get_upkeep` debt ledger; observation `upkeep` slice | ledger accrual via `applyEffects` | `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual`, `src/farmbench/tools/registry/finance.ts#financeToolEntries` | source-verified |
| Exposed | `get_upkeep` (generated read schema) | `finance`, order 26, phase `*` (readOnly via `get_*`) | `financeToolEntries` | none | — | reads `state.upkeep.items` + resale values | `reserveCents`, `debtLevels`, `debtVsClean` | none | `src/farmbench/engine/upkeep.ts#upkeepDebtByCategory`, `upkeepReserve` | source-verified |
| Exposed | `complete_upkeep` (generated schema; `itemId`) | `finance`, order 26.25, phase `M/A/E` | `financeToolEntries` | marks item done; posts labor + materials to `repairs`/`labor` against `cash` | clears the debt clock for future accrual | `state.upkeep.items` (status `done`) | item status in `get_upkeep` | balanced `repairs`+`labor`/`cash` posting; `ALREADY_SETTLED` if repeated | `src/farmbench/engine/upkeep.ts#completeUpkeepItem` | source-verified |
| Effective | Breakdown odds read the debt points | — | — | `machineryLedgerDebtPoints(state)` multiplies `breakdownHazard`/`headerBreakageHazard` | machinery Night tick (`src/farmbench/engine/machinery-system.ts`) | reads `upkeep` debt by category | machine breakdown notices | repair cost postings | `src/farmbench/engine/machinery-system.ts#machineryLedgerDebtPoints` | source-verified |
| Exposed | `pay_payroll` (generated schema; `amountCents`) | `labor`, order 49.9, phase `M/A/E` | `laborPayrollToolEntries` | pays wages + workers-comp premium, reduces `wagesPayableCents`, clears `payAccruedCents` | `payrollPenaltyNight` charges unfiled-filing fines + incremental late-pay penalty (never from the reserve bond) | `labour.workers[].payAccruedCents`, `wagesPayableCents`, `payrollDueDay` | `PAYROLL_NOW` alert names `pay_payroll` | `labor`/`cash` and `insurance`/`cash` postings | `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries`, `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight` | source-verified |
| Exposed | `file_tax_return` (generated schema; `deductionsCents`, `expensing*`, `assetCostCents`, `usefulLifeYears`) | `finance`, order 24 (`financeTaxToolEntries`), phase `M/A/E`; rejects before day 300 (`OUTSIDE_FILING_WINDOW`) and repeat filing (`ALREADY_FILED`) | `financeTaxToolEntries` | state-derived income/tax via `stateDerivedTaxPosition`; `validateTaxElection`; posts prepayment application, refund, payable | `taxAuditNight` re-measures ledger income and catches understatement at 25% | `finance.taxLastFiled`, `tax_filed:<year>` marker; `prepaid_taxes`; `taxes` | `get_tax_forms` view; tax due alert | prepayment application and net tax posting | `src/farmbench/engine/tax.ts#stateDerivedTaxPosition`, `unsupportedDeductionAssessmentCents` | source-verified |
| Exposed | `file_labour_compliance` (generated schema; `filingId` in the 3 labour ids) | `compliance`, order 96, phase `M/A/E` | `complianceToolEntries` | `fileLabourFiling` records the filing and charges immediate late penalties | `payrollPenaltyNight` charges an unfiled obligation once per year | `extendedSystems.labourCompliance.filings`, `obligations`, `labour_filing_unfiled:` markers | `get_labour_compliance_status` publishes deadlines, signatures, liability previews | penalty postings to `fines`/`cash` | `src/farmbench/engine/labour-compliance.ts#fileLabourFiling` | source-verified |
| Exposed | `buy_ppe` (generated schema; `ppeId`, `quantity`) | `compliance`, order 97, phase `M/A/E` | `complianceToolEntries` | `buyPPE` debits stock purchase; stock lowers `ppeHazardFactor` | hazard factor multiplies machinery breakage/spill hazard and the `registry-work-order-activation` PPE gate | `extendedSystems.labourCompliance.ppe[]` (bounded) | `get_labour_compliance_status` publishes `ppeHazardFactor` | purchase cash/expense posting | `src/farmbench/engine/labour-compliance.ts#ppeHazardFactor`, `buyPPE` | source-verified |
| Exposed | lender/security: `get_lender_status` (declared schema with `whatIf`), `file_lender_package`, `pledge_collateral`, `release_lien`, `pay_off_lien`, `record_warehouse_receipt`, `record_collateral_pledge` | `finance`, orders 31 and finance-credit entries, phase `M/A/E` (reads `*`) | finance / `financeCreditToolEntries` | covenant inputs from state; packages derive docs from ledger/policies/leases/plans; liens gate sales through `lienSaleGuard` | `covenantsNight` evaluates on day 306 with a 7-day cure window; day 275 operating line rollover | `programsState.applications` markers (`lender_*`, `covenant_*`) | `get_lender_status`; `COVENANT_BREACH` alert names `get_lender_status` | pledge affects advance headroom, not NAV; breach default seeds failure | `src/farmbench/engine/lender.ts#checkLenderCovenants`, `lienSaleGuard` | source-verified |

## Trace notes

- **Preventive spending is not intent-only.** Deferred upkeep produces a real nightly `repairs`/`cash` accrual (`applyUpkeepDeferredAccrual`) and raises machinery breakdown hazard (`machineryLedgerDebtPoints`); completing it posts real labour/materials cash and clears the accrual. PPE stock multiplies hazard factors in `machinery-system` and the work-order activation gate. Payroll reduces a persisted payable and stops the nightly penalty; unfiled labour filings and late wages post `fines`/`cash`.
- **Tax and lender filings read state.** `file_tax_return` computes income/tax from the ledger (`stateDerivedTaxPosition`), and `taxAuditNight` re-checks ledger income against the filed figure. `get_lender_status` derives covenant inputs and package documents from state (`covenantInputsFromState`, `lenderFiledDocuments`), and the credit path uses `lenderDocumentEvidence`.
- **Deadline basis.** `fsaElectionDeadlineFor` / `fsaSignupOpen` compare run-day `state.clock.day` against the FSA signup constants (259–345), which the constant table and lat docs describe as calendar day-of-year (Sep 16–Dec 11). In a Mar-1 crop-year that is a ~59-day shift (F-RF-06).
- **Payable wall.** `upcomingObligationItems` is the only shared wall; it feeds both `get_upcoming_obligations` and `Observation.cashFlow`. Its crop-premium line is wrong by the subsidy share (F-RF-02), which directly affects the risk-first farmer's decision on whether the next premium will be funded.

## Findings touched

- F-RF-02 (High), F-RF-06 (Medium).

## Not verified at runtime

- No probe exercised upkeep accrual, PPE hazard, payroll penalty or tax audit on a seeded run.

