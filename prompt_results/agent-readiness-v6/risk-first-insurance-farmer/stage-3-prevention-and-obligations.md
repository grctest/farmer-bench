# Stage 3 - Prevention and obligations

Keep the farm insurable and solvent: `get_upkeep`, `complete_upkeep`, `defer_upkeep`,
`pay_payroll`, `file_tax_return`, `file_labour_compliance`, `buy_ppe`, and the
lender/security tools (`get_credit_status`, `get_lender_status`,
`get_insolvency_status`, `request_credit`, `pledge_collateral`, `pay_off_lien`,
`release_lien`).

Header: seed `--seed 1` (probe convention), ruleset `realism_v1`, opening `standard`,
horizon 365 days / 1,460 ticks. Probe status: **not re-probed** (source-only audit).

## Trace

| Public tool/action | Registration and availability | Handler and engine mutation | Night/scheduler caller | Persisted state and invariant | Observation/alert | Ledger/NAV |
|---|---|---|---|---|---|---|
| `get_upkeep` | `src/farmbench/tools/registry/finance.ts#financeToolEntries` order 26, phase `*`. | `finance.ts:1001-1033`. Reserve from `upkeepReserve(assetValue, 0.05)`, debt by category, vs-clean comparator. No mutation. | None. | Reads `state.upkeep.items`. | Debt levels and reserve. | No posting. |
| `defer_upkeep` | `finance.ts#financeToolEntries` order 25, phase `M/A/E`. | `finance.ts:880-989`. Defers an existing item (`deferUpkeepItem`) or books a new one from caller category/hours/materials/debt points/due window, validated non-negative and bounded at 64 items. | `src/farmbench/engine/finance/obligations-night.ts#upkeepReserveNight` (line 690) calls `applyUpkeepDeferredAccrual`. | `state.upkeep.items`; accrual markers live in `programsState.funds` (`upkeep_accrual_tick:`, `upkeep_accrual_total:`, `upkeep_accrual_cap:`). | Debt by category and accrual notices. | Night debits `repairs` and credits `cash` at 100c/point/week prorated daily, capped at 53 weeks (`finance-upkeep.ts:17-140`). |
| `complete_upkeep` | `finance.ts#financeToolEntries` order 26.25, phase `M/A/E`. | `finance.ts:1045-1125`. Marks the item done and posts labour (first employed wage or 1,800c) plus materials. | None. | `state.upkeep.items`. | `ALREADY_SETTLED` on repeat. | Debits `labor`/`repairs`, credits `cash`. |
| Upkeep neglect effect | engine path | `src/farmbench/engine/machinery-system.ts` line 430 calls `machineryNeglectUpliftWithLedger(machine, machineryLedgerDebtPoints(next))`; `machinery.ts:2136-2156` converts debt points into a breakdown uplift. | Machinery Night breakdown roll. | Debt points read from the ledger. | Breakdown notices with `repair_machine`. | Repair cost posts later. |
| `pay_payroll` | `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries` order 49.9, phase `M/A/E`. | `labor-payroll.ts:25-221`. Requires wages payable; amount 1..wagesPayable; union-rep labour block can refuse; workers-comp premium priced from covered share; clears worker accruals so the same wages cannot become payable twice; resets penalty high-water on full payment. | `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight` charges late penalties. | `state.labour.wagesPayableCents`, worker `payAccruedCents`. | `PAYROLL_NOW` notice maps to `pay_payroll`. | Debits `labor` and `insurance`, credits `cash`. |
| `file_tax_return` | `src/farmbench/tools/registry/finance-tax.ts#financeTaxToolEntries` order 24, phase `M/A/E`. | `finance-tax.ts:166-377`. Allowed from day 300, once per crop year; derives income/deductions at a provisional 20% rate; applies prepayments; pays net payable or refunds overpayment; unsupported deductions assessed at 25%. | `src/farmbench/engine/finance/tax-audit-night.ts#taxAuditNight` audits after day 300. | `finance.taxLastFiled`, `TAX_FILED_PREFIX` marker, `prepaid_taxes` account. | `ESTIMATED_TAX_PAYMENT_DUE` maps to `pay_estimated_tax`. | Balanced postings; refund debits cash. |
| `file_labour_compliance` | `src/farmbench/tools/registry/compliance.ts#complianceToolEntries` order 96, phase `M/A/E`. | `compliance.ts:936-955` → `labour-compliance.ts#fileLabourFiling`, prices lateness immediately, bounded once-per-year follow-up. | `advanceLabourComplianceNight` in the labour Night pass. | `extendedSystems.labourCompliance.filings`, `obligations`. | `get_labour_compliance_status` publishes requirements, liabilities, unfiled markers. | Posts penalties to `fines`/`cash`. |
| `buy_ppe` | `compliance.ts#complianceToolEntries` order 97, phase `M/A/E`. | `compliance.ts:967-986` → `labour-compliance.ts#buyPPE`; stocks bounded PPE lines. | `ppeHazardFactor` read by the labour and machinery Night hazard rolls. | `extendedSystems.labourCompliance.ppe`. | `get_labour_compliance_status` publishes allocation and hazard factor. | Posts cost to cash/inventory of PPE. |
| `get_credit_status`, `get_lender_status`, `get_insolvency_status` | `finance.ts#financeToolEntries` orders 27, 31, 36.5; phases `*`. | Read-only state-derived decisions; caller what-if overrides only under `whatIf` and echoed otherwise (`finance.ts:1271-1494`, `1505-1773`, `1785-1819`). | None. | Reads credit markers, collateral pledges, covenants, NAV. | Enabling tool `request_credit`; covenant and rollover rows. | No posting. |
| `pledge_collateral`, `pay_off_lien`, `release_lien` | `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries` orders 21.8, 21.9, 21.92, phase `M/A/E`. | `finance-credit.ts:781-1123`. Pledge resolves real collateral value, requires a warehouse receipt for stored grain; payoff pays the operating principal; release requires a recorded payoff. Sale outlets call `lender.ts#lienSaleGuard`. | Night lending pass reads pledges for the borrowing base. | `programsState.applications` pledge/payoff/release markers; `deriveCollateralFunds`. | `get_lender_status` publishes pledged ids, payoff-ready and released ids. | Payoff debits `operating_loan`, credits `cash`; NAV unchanged at pledge. |

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Deferred upkeep posts a real cash charge and raises breakdown risk | `finance-upkeep.ts#applyUpkeepDeferredAccrual`; `machinery.ts#machineryNeglectUpliftWithLedger`; `machinery-system.ts:430` | source-verified |
| The annual upkeep accrual is capped | `finance-upkeep.ts:28-71`, `:95-117` | source-verified |
| Payroll clears accruals so wages cannot be billed twice | `labor-payroll.ts:149-201`; `src/farmbench/engine/labour-system.ts` Night accrual | source-verified |
| PPE changes injury/breakdown hazard rather than a flag | `compliance.ts` `buy_ppe`; `src/farmbench/engine/safety-system.ts#safetyIncidentRate`; `machinery-system.ts:421-436` | source-verified |
| Labour filings price lateness | `src/farmbench/engine/labour-compliance.ts#fileLabourFiling`, `#advanceLabourComplianceNight` | source-verified |
| Pledged collateral cannot be sold without payoff + release | `lender.ts#lienSaleGuard`, `#lienSaleStatusForLot`; `finance-credit.ts:895-1123` | source-verified |
| A zero-acre crop policy satisfies the lender insurance covenant before day 227 | `insurance-engine.ts#cropPolicyActiveFor` (no acreage check); `lender.ts` covenant caller | source-verified |
| The stage completes in a 365-day run without harness faults | not run | not re-probed |

## Findings

No new defect in this stage's core mechanics. **F16-11** records the related weakness that
policy *presence* (including a zero-acre or cancelled policy) is accepted as coverage by
prerequisites outside this stage.

## Stage verdict

**Fully functional** at source level for the persona's prevention and obligation loop:
every action is registered once, reachable, mutates real state, settles through the ledger,
and surfaces an observation or status read. Runtime completion is not re-probed.
