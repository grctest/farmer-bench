# Stage 5 — Payroll

**Stage verdict: Partially functional.** `pay_payroll` is exposed, reachable, validates integer partial amounts against the payable, settles wages plus the covered-share workers-comp premium once, draws down worker accrual so the Night pass cannot re-bill, and resets the penalty high-water mark when the bill clears. The 7-day deadline, compounding late fee and once-only Night posting are live. One Low defect remains: cash is mirrored by hand rather than derived from the journal (LC-5).

**Basis:** standard ruleset, default opening scenario, 365-day horizon; seed `42` historical lead only; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol / line | Evidence class | Status |
|---|---|---|---|
| `pay_payroll` registered once, labor domain, `action:'pay'`, order 49.9, phase M/A/E | `tools/registry/labor-payroll.ts#laborPayrollToolEntries` (15–25) | source-verified | pass |
| Schema admits `amountCents`/`amount_cents`; optional amount defaults to full payable | `input-schema-fallbacks.json#tools.pay_payroll`; `labor-payroll.ts` (35–39) | source-verified | pass |
| Caller amount bounded: safe integer, > 0, ≤ wagesPayable; no wages → `VALIDATION_ERROR` | `labor-payroll.ts` (27–50) | source-verified | pass |
| Wages posted `labor`/`cash`; covered-share comp premium posted `insurance`/`cash` | `labor-payroll.ts` (113–148) | source-verified | pass |
| Covered share derived from persisted seams/worker pay, never a caller price | `labor-payroll.ts` (63–101); `labour-management.ts#workersCompPremiumCents` (786–791) | source-verified | pass |
| Same-day payment draws down each worker's accrual so Night cannot mint a second payable | `labor-payroll.ts` (149–168); `labor-system.ts` (1064–1085) | source-verified | pass |
| Clearing the bill resets `payrollOverdueDays` and `payrollPenaltyAssessedCents` to 0 | `labor-payroll.ts` (192–200) | source-verified | pass |
| 7-day deadline, compounding rate 2%/day, once-only incremental Night posting with high-water clamp | `labour-management.ts#PAYROLL_DEADLINE_DAYS` (572), `#payrollPenaltyCents` (770–783); `finance/payroll-night.ts#payrollPenaltyNight` (94–175) | source-verified | pass |
| Review withholding: `settleWorkerPay` escrows on failed critical review; `failedReviewWithholdingCents` prices from tasks; `verify_task` releases | `engine/labor.ts#settleWorkerPay` (399–441), `#failedReviewWithholdingCents` (477–495); `delegation.ts` (409–448) | source-verified | pass |
| Night comp claims: medical + wage replacement, covered → deductible, posted to insurance/cash once | `labor-system.ts#createLaborSystem` (1017–1058); `labour-management.ts#workersCompClaimCents` (798–817), `#workersCompFarmCostCents` (825–834) | source-verified | pass |
| Union-rep advice blocks payroll with an enabling tool | `labor-payroll.ts` (51–62); `engine/consultation.ts#unionRepLabourBlock` | source-verified | pass |
| Rejection paths non-destructive (unchanged state returned) | `labor-payroll.ts` (30, 46, 58, 105) | source-verified | pass |
| Cash mirrored by subtraction rather than ledger balance | `labor-payroll.ts` (203–206) | source-verified | **LC-5** |

## Complete trace

**Public tool / action + exact schema.** `pay_payroll`, `action:'pay'`, order 49.9, phase `M/A/E`; provider keys include `amountCents`/`amount_cents` plus common id/filter keys; handler `numberArg('amountCents', numberArg('amount_cents', wagesPayable))`. `set_workers_comp` (order 49.95) sets the per-worker coverage flag with `workerId`/`worker_id` and boolean `covered`/`workersComp*`. Source-verified.

**Registration and availability predicate.** Single entries in `laborPayrollToolEntries`; admitted via `TOOL_REGISTRY`/`availableToolsForState` in M/A/E. No placeholder/shadow duplicate found. Source-verified.

**Handler.** `labor-payroll.ts` 25–221 (pay) and 233–280 (comp flag). Validation → union-rep block → covered-share premium → cash sufficiency → two balanced postings → accrual drawdown → state return. Source-verified.

**Engine mutation.** `state.labour.{wagesPayableCents,payrollOverdueDays,payrollPenaltyAssessedCents,payrollDueDay,payrollDueYearIndex}`, worker `payAccruedCents`, `state.ledger`, `state.finance.cashCents`, `state.workerSeams[].workersCompCovered`. Source-verified.

**Scheduler / Night caller.** `labor-system.ts#createLaborSystem` accrues wages at Night (1064–1085), quotes (never posts) the compounding fine (1102–1105), posts comp claims (1017–1058); `finance-system.ts#createFinanceSystem` calls `payrollPenaltyNight` at 163, which posts the incremental fine and clamps the high-water mark (94–175). Source-verified.

**Persisted state and invariants.** `WorkerState.payAccruedCents`, `withheldPayCents`, `LabourState.wagesPayableCents`/deadline fields; `assertWithholdingReconciled` (labor.ts 449–474) guards the escrow seam; `assertStateInvariants` hub. Source-verified.

**Observation / alert.** `get_upcoming_obligations` publishes `payroll-deadline`/`payroll-now` items with the wage bill (`obligations-night.ts` 99–125); `observe-alerts.ts#deadlineObservation` (913–922) names `pay_payroll`; Night `PAYROLL_NOW`/`PAYROLL_LATE_PENALTY` notices and `observe-alerts.ts#labourComplianceObservation` disclose the assessed total. Source-verified.

**Ledger / NAV settlement.** Wages `labor` debit / `cash` credit; premium and comp claims `insurance` debit / `cash` credit; late fee `fines` debit / `cash` credit. Unpaid wages are a NAV liability via `scoring.ts#outstandingObligationsCents` (1554–1585), counted once. Source-verified.

**Exact source symbols (index).** `tools/registry/labor-payroll.ts#laborPayrollToolEntries`; `engine/labor.ts#settleWorkerPay#failedReviewWithholdingCents#workerAvailable`; `engine/labour-management.ts#PAYROLL_DEADLINE_DAYS#payrollPenaltyCents#workersCompPremiumCents#workersCompClaimCents`; `engine/finance/payroll-night.ts#payrollPenaltyNight`; `engine/labor-system.ts#createLaborSystem`; `engine/scoring.ts#outstandingObligationsCents`.

**Evidence class:** **source-verified**; no runtime probe.
