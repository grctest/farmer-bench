# Stage 6 — Payroll and compliance

## Intended behavior

The agent can pay accrued wages before the seven-day deadline, understand compounding penalties, set workers' comp, resolve claims, file employment records, buy PPE, and keep onboarding/training costs visible. Design references: `lat.md/finance-night.md#Insurance and payroll`, `lat.md/machinery-labor.md#Hiring, morale, and comp`, and `lat.md/compliance-trade.md#Employment compliance and PPE`.

## Exposure, reachability, and discovery

- **[R]** `pay_payroll`, `set_workers_comp`, `file_labour_compliance`, `get_labour_compliance_status`, and `buy_ppe` are registered and callable.
- **[R/S]** Payroll and labour filing deadlines are exposed in observations through `namedDeadlines`; compliance status lists requirements and current PPE.
- **[S]** Generated schemas have 417–428 properties and no required fields; see V5-M8.

## Payroll settlement

- **[R]** One worker accrued 54,000 cents over nine days without payment. The bill became one day overdue, a 1,080-cent late penalty posted, and `pay_payroll` cleared the bill.
- **[R]** The payment included a 3,240-cent covered workers' comp premium.
- **[S]** `src/farmbench/engine/labor-system.ts#createLaborSystem` stamps the due date on the first Night with unpaid wages and ages it against `PAYROLL_DEADLINE_DAYS = 7`.
- **[S]** `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight` posts the incremental compounding fine and records `PAYROLL_LATE_PENALTY`.
- **[T]** Selected payroll tests passed, including full/partial clearing and premium pricing after Night zeroing.
- **[S]** `pay_payroll` reports `payBasisCents` from the last settled per-worker amounts, not the amount being paid; the probe paid 54,000 cents while `payBasisCents` was 6,000. Premium calculation itself used the payment amount and covered share. See V5-L3.

## Workers' compensation

- **[R]** Coverage flags changed successfully between covered and uncovered.
- **[S]** Covered claims cost the farm the 5,000-cent deductible; uncovered claims cost the full medical-plus-wage-replacement schedule (`src/farmbench/engine/labour-management.ts#workersCompFarmCostCents`).
- **[S]** Claims post at Night through `createLaborSystem`; contractor bookings are excluded from the worker coverage seam.
- **[S]** The seed-1 run did not force an injury, so claim settlement is source-verified rather than runtime-probed.

## Employment filings

- **[R]** Filing on day 1 and advancing to day 61 produced no fine.
- **[R]** Filing on day 61 charged 1,500 cents immediately; the next Night added a 3,000-cent follow-up and stamped `penalizedYears: [0]`.
- **[R]** Never filing and advancing to day 61 produced zero fines. Filing then charged only the late-filing amount.
- **[S]** `src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight` iterates existing filing records and skips requirements with no record. It has no missing-filing sweep (V5-H3).
- **[S]** Observations still show overdue `labour_filing` deadlines, so the agent can discover the obligation even though Night does not enforce it.

## PPE and safety

- **[R]** One respirator changed `ppeHazardFactor` from 1 to 0.5 and cost 900 cents.
- **[S]** `ppeHazardFactor` uses the best positive stock line and scales worker/owner injury rolls. Stock is not consumed, assigned per worker, or degraded, so one unit confers a permanent farm-wide discount.
- **[T]** Compliance/safety tests passed for late filing pricing, PPE hazard reduction, and dispatcher reachability.

## Withheld wages and onboarding costs

- **[R/S]** Failed critical work withheld 4,000 cents and emitted a `verify_task` hint, but no public path released the money; see Stage 5/V5-H2.
- **[R/S]** Hiring posts a surged hiring cost; training posts 12,500 cents; certification exams post 6,000 cents; bonuses post immediately to labor/cash.
- **[S]** Onboarding cost is represented as reduced effective hours/pay rather than a separate ledger fee. Because the ramp never expires for low-skill workers, this surcharge persists indefinitely.

## Night settlement and economics

- **[S]** Night order is delegation close → reliability/performance → domain passes → compliance follow-up, with payroll fines later in the finance sequence.
- **[R]** The managed year attempted payroll 362 times: 299 payments succeeded and 63 returned `INSUFFICIENT_FUNDS`.
- **[R]** It ended with 3,091,126 cents of wages payable, 5,121,431 cents of debt, and 2,500 cents of fines.
- **[S]** Unpaid wages are included in upcoming obligations/NAV through `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`; the crew's economic burden is not hidden.

## Exact fixes

1. `src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight`: iterate every annual requirement, synthesize a missing record, and post the bounded daily/capped penalty when unfiled after `dueDay`; emit a notice and enabling tool.
2. `src/farmbench/engine/labor.ts#settleWorkerPay` and payroll registry: keep withheld wages in payable or add an authorized release action; reconcile `withheldPayCents` to the ledger.
3. `src/farmbench/tools/registry/labor-payroll.ts#pay_payroll`: compute/report `payBasisCents` from the amount and actual covered composition being paid, not stale `lastSettledPayCents`.
4. `src/farmbench/engine/labour-compliance.ts#buyPPE` / `ppeHazardFactor`: model issue/consumption or per-worker stock if permanent farm-wide stock is not intended.
5. `src/farmbench/engine/labor-system.ts#createLaborSystem`: avoid idle-hour wage accrual or expose a deliberate standby/salary policy.

## Verdict

**PARTIAL.** Payroll clearing, deadline aging, late penalties, comp flags/premiums, late filing, and PPE are live. Missing-filing enforcement is absent, withheld pay is unrecoverable, and the full-year crew could not fund payroll.
