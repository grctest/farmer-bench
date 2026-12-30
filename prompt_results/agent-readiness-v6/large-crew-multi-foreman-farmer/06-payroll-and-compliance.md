# Stage 6 — Payroll and compliance

Scope: `pay_payroll`, `set_workers_comp`, `file_labour_compliance`, `get_labour_compliance_status`; accrued
wages, review withholding, comp premiums/claims, seven-day deadlines, late penalties, PPE effects,
once-per-year follow-up charges.

Evidence class for the whole stage: **source-verified**.

## Evidence matrix

| Gate | Tool / action | Schema (provider, generated) | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Symbol |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `pay_payroll` | generated: `amount_cents`, `amountCents` via alias expansion | `order 49.9`, `M/A/E`, always available | `pay_payroll` invoke | pays `min(amount, wagesPayable)`; posts wage debit + comp premium; draws `payAccruedCents` down; resets `payrollOverdueDays`/`payrollPenaltyAssessedCents` when cleared | `payrollPenaltyNight` compounds overdue bills; `createLaborSystem` accrues new payables | `labour.wagesPayableCents`, `payrollDueDay`, `payrollOverdueDays`, `payrollPenaltyAssessedCents`; `workerSeams.workersCompCovered` | returns `paidCents`, `premiumCents`, `remainingPayableCents`, `coveredHands`, `reviewWithheldCents` | debit `labor` / credit `cash` (wages); debit `insurance` / credit `cash` (premium, 6% of covered share); `INSUFFICIENT_FUNDS` → `borrow_operating_line` | `src/farmbench/tools/registry/labor-payroll.ts:19` |
| Exposed | `set_workers_comp` | generated: `worker_id`, `covered`, `workersCompCovered`, `workers_comp` | `order 49.95`, `M/A/E` | sets `workerSeams[].workersCompCovered` (merge, not replace); contractors rejected | — | `createLaborSystem` claim hook reads it | seam boolean; `workersCompClaimCents` + `workersCompFarmCostCents` charge the deductible or the full schedule | `workersCompCovered` echoed by `hire_worker` | claim posts `insurance`/`cash` at Night | `registry/labor-payroll.ts:227`, `labour-management.ts#workersCompClaimCents`, `#workersCompFarmCostCents` |
| Exposed | `file_labour_compliance` | generated: `filing_id` | `order 97` (`compliance.ts:941`), `M/A/E` | `fileLabourFiling` | records the filing in `labourCompliance.filings`; charges `fullPenalty - priorCharged` | `advanceLabourComplianceNight` charges the follow-up remainder and the unbilled unfiled obligations | `filings` capped at 30; `obligations`; `programsState.applications` marker `labour_filing_unfiled:<year>:<id>` | `UNKNOWN_PROGRAM`, `ALREADY_FILED`, `RECORD_CAP_EXCEEDED`; returns `priorChargedCents`, `followUpCents`, `annualLiabilityCents` | debit `fines` / credit `cash` | `engine/labour-compliance.ts#fileLabourFiling` |
| Exposed | `get_labour_compliance_status` | generated (no args) | `order 98` (`compliance.ts:1002`), `phase '*'`, `readOnly` | reads `LABOUR_FILING_REQUIREMENTS`, `filings`, `ppe`, `ppeStatus`, `ppeHazardFactor`, `unfiledMarkers`, `obligations`, `chargedUnfiledPenaltyCents`, `liabilityPreviews` | none | — | reads | yes (all of the above) | — | `engine/labour-compliance.ts`, `compliance.ts:1002` |
| Exposed | `buy_ppe` | generated: `ppe_id`, `quantity` | `compliance.ts:972`, `M/A/E` | `buyPPE` | appends/merges PPE line | `ppeHazardFactor` read by the Night injury roll and the spray gate | ≤ 12 lines; `ppeHazardFactor` scales by coverage | `ppeStatus`, `ppeHazardFactor` | debit `equipment` / credit `cash` | `engine/labour-compliance.ts#buyPPE` |
| Night | `payrollPenaltyNight` | — | sixth in the finance Night order (`finance-system.ts:161`) | compounds overdue payroll; charges a 2-day follow-up for unfiled labour obligations and writes the `labour_filing_unfiled:<year>:<id>` marker | — | `createFinanceSystem` Night | `programsState.applications`, `payrollPenaltyAssessedCents` (high-water clamped after payment) | `PAYROLL_LATE_PENALTY` (no enabling tool), `LABOUR_FILING_UNFILED` (no enabling tool — CRE6-08) | debit `fines` / credit `cash` | `engine/finance/payroll-night.ts` |
| Night | `advanceLabourComplianceNight` | — | last in `runNightDomainPasses` (`labor-system.ts:588`) | charges full unfiled penalty + once-per-year follow-up; **returns early when `labourCompliance` is undefined (CRE6-02)** | — | `createLaborSystem` Night | `obligations`; `filings[].penalizedYears` | `LABOUR_FILING_OVERDUE` with `enablingTool: file_labour_compliance` | debit `fines` / credit `cash` | `engine/labour-compliance.ts:376` |

## Trace — wage, withholding, comp and filings

1. **Accrual.** `assign_task` accrues `payAccruedCents`; `createLaborSystem` at Night calls
   `settleWorkerPay(worker, failedReviewWithholdingCents(...))` → moves accrual to `wagesPayableCents`
   (or `withheldPayCents` for a just-failed critical ticket). `payrollDueDay` is set when the bill opens
   (`labour.ts:402`, `labor-system.ts:985`).
2. **Deadline and penalty.** `PAYROLL_DEADLINE_DAYS = 7`, `PAYROLL_LATE_RATE_PER_DAY = 0.02`.
   `payrollPenaltyCents(bill, days)` is convex; `payrollPenaltyNight` posts only the incremental amount
   over `payrollPenaltyAssessedCents`, and `pay_payroll` resets that high-water mark when the bill clears.
3. **Comp.** `WORKERS_COMP_PREMIUM_RATE = 0.06` on the covered share; a claim costs the 5,000c deductible
   when covered and the full schedule (`15,000`/`60,000` + 2/3 wage replacement) when not. Claims are posted
   by `createLaborSystem` at Night from the rolled injury, never from the reserve bond.
4. **Employment filings.** Three obligations (`minimum_wage_report` due 60, `guest_worker_plan` due 120,
   `pesticide_applicator_filing` due 90) with daily penalties 1,500/2,000/2,000 and caps 45,000/50,000/60,000.
   `LABOUR_FOLLOW_UP_DAYS = 2` bounds the follow-up.
   - With the seam present: `advanceLabourComplianceNight` charges the full capped penalty for a never-filed
     obligation, records an `obligations` row, writes the marker and posts a `LABOUR_FILING_OVERDUE` notice
     with `enablingTool: file_labour_compliance`. `payrollPenaltyNight` then skips (marker exists).
   - **Without the seam** (the opening state of any crew that never bought PPE and never filed):
     `advanceLabourComplianceNight` returns before doing anything, and `payrollPenaltyNight` charges only
     `labourFollowUpPenaltyCents` (3,000 / 4,000 / 4,000 c) and writes the marker. Nothing adds an
     `obligations` row, so `get_labour_compliance_status.chargedUnfiledPenaltyCents` stays 0 while cash was
     reduced.
   - A later late filing in that state charges the full penalty again because `priorChargedCents` is read
     from `obligations` (absent): total can reach `cap + 2-day follow-up` (e.g. 48,000 > 45,000).
5. **PPE.** `ppeHazardFactor` = `1 - min(1, allocated/heads) * (1 - bestFactor)`; `safetyIncidentRate` =
   `baseRate × 0.5 (cert) × (1 + fatigue/100) × ppeFactor`. `sprayPPEStocked` gates a spray booking.
6. **Observation.** `labourComplianceObservation` (`observe-alerts.ts:5482`) publishes `assessedPenaltyCents`,
   `lastPenaltyNight`, `unfiledMarkers`, `unfiledForms` (with `enablingTool: file_labour_compliance`) and
   `enablingTool: get_labour_compliance_status`.
7. **NAV.** `outstandingObligationsCents` (`scoring.ts:1676`) adds `wagesPayableCents` and the total
   `withheldPayCents` escrow, so unpaid or withheld wages are a liability and cannot be dodged.

## Findings

- **CRE6-02 (High)** — labour filing enforcement is gated on the optional seam (up to 144,000c/yr under-billed)
  and a later late filing can overshoot the published cap.
- **CRE6-08 (Low)** — the finance `LABOUR_FILING_UNFILED` notice has no `enablingTool`.

## Stage verdict

**Partially functional (source-verified).** Payroll, withholding, comp and PPE are complete and reconcile to
cash/NAV; the employment-filing penalty path is materially under-enforced when the compliance seam has never
been touched.
