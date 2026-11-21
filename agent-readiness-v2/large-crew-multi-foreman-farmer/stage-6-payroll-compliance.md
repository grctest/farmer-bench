# Stage 6 — Payroll and compliance: keeping a large crew current

**Agent goal:** pay the accrued wage bill before the 7-day deadline, set workers'-comp coverage, file employment records on time, stock PPE, and avoid the compounding late-payroll penalty that can bankrupt a large crew.

**Intent:** `lat.md/machinery-labor.md#Hiring, morale, and comp`; `lat.md/compliance-trade.md#Employment compliance and PPE`; `lat.md/finance-night.md#Insurance and payroll`; `lat.md/tools.md#Observations`. The published contract: payroll is bounded by `PAYROLL_DEADLINE_DAYS = 7` and `payrollPenaltyCents`; workers' comp is priced by `workersCompPremiumCents`/`workersCompClaimCents`; `LABOUR_FILING_REQUIREMENTS` publishes wage-record/guest-worker deadlines with daily penalties; `buyPPE`/`ppeHazardFactor` reduce injury rolls (`lat.md/machinery-labor.md:29`; `lat.md/compliance-trade.md:49-53`).

## What works now (verified)

- `pay_payroll` is registered in the `labor` domain with a closed schema (`src/farmbench/tools/registry/labor-payroll.ts:14-151`). It pays down `wagesPayableCents`, posts wages to `labor`/`cash`, posts a 6% comp premium on covered hands to `insurance`/`cash`, and returns `paidCents`, `premiumCents`, `remainingPayableCents`, `coveredHands`. Seed-1 probe: `pay_payroll({})` → OK, `paidCents: 23900`, `premiumCents: 1434`, `remainingPayableCents: 0`, `coveredHands: 4`.
- The deadline is real: Night ages the bill, quotes the compounding penalty and `payrollPenaltyNight` posts the incremental `fines`/`cash` charge once (`src/farmbench/engine/labor-system.ts:789-900`; `src/farmbench/engine/finance/payroll-night.ts`; `src/farmbench/engine/labour-management.ts:515,713-726`). No penalty before the 7-day window. A crew-heavy run without revenue still goes bankrupt from unpaid wages — payroll settlement is a hard constraint, not a notice.
- `set_workers_comp` is real (`labor-payroll.ts:152-211`; `labor-system.ts:754-797`); covered injuries cost the deductible, uncovered the full schedule (`labour-management.ts:729,741`). Seed-1 probe: `set_workers_comp(W-1, true)` → OK.
- Filings and PPE are registered in the compliance domain with real handlers (`src/farmbench/tools/registry/compliance.ts:711-785`). Seed-1 probe: `file_labour_compliance({ filingId: 'minimum_wage_report' })` → OK with `penaltyCents: 0`; `get_labour_compliance_status` listed both requirements (due days 60 and 120, daily penalties 1,500¢/2,000¢, caps); `buy_ppe({ ppeId:'respirator', quantity:2 })` → OK. `fileLabourFiling` prices lateness immediately (`src/farmbench/engine/labour-compliance.ts:126-208`) and `advanceLabourComplianceNight` charges a bounded once-per-year follow-up (`:214-261`). `ppeHazardFactor` (`:112`) and `buyPPE` (`:267`) are live.
- Duplicate-notice crashes are fixed across labor/compliance: `uniqueNoticeId` is applied at every labor notice builder (`src/farmbench/tools/registry/labor.ts:1256`; `src/farmbench/engine/labor-system.ts:337,395,425,520,937`).
- Payable quotes (`retentionOfferCents`, `payrollDepositCents`, `workersCompPremiumCents`, penalty quote) are published in `extendedSystems.labourManagement` each Night (`labor-system.ts:833-891`).

## What is broken or missing now

**CF-10 (Medium, still-open) — full payment leaves stale due markers.** `pay_payroll` preserves `payrollDueDay`, `payrollDueYearIndex` and `payrollOverdueDays` whenever `remaining > 0` but writes none when `remaining === 0` (`src/farmbench/tools/registry/labor-payroll.ts:104-133`). Night resets them only when it next sees `wagesPayable === 0` (`src/farmbench/engine/labor-system.ts:842-860`), so wages accrued again in the same day after a full payment inherit the old due day and can be charged a penalty sooner than the published 7-day window. A large crew pays and re-accrues constantly. **Fix:** on `remaining === 0`, explicitly set `payrollDueDay: undefined`, `payrollDueYearIndex: undefined`, `payrollOverdueDays: 0` in the returned labour seam. Add a test for pay-then-accrue in one day.

**CF-5 (Medium, still-open) — compliance/payroll alerts are thin.** Observation exposes a 14-day payable/cash-runway view (`lat.md/tools.md#Observations`) but has no crew-specific alert for "payroll due in N days", "comp coverage missing for W-x" or "labour filing due day 60/120". The agent must call `get_labour_compliance_status` (compliance domain) or read `labourManagement` from a dedicated tool. **Fix:** add crew-compliance alerts to `buildObservation` and name the relevant tools in the provider prompt cheat-sheet.

**CF-5/CF-9 (Medium, still-open) — late pay does not raise attrition.** The quit roll still uses fixed `QUIT_PROBABILITY` at `morale <= QUIT_MORALE_FLOOR` (`labor-system.ts:71-73,722-734`) rather than `resignationRisk(worker.fatigue, payrollOverdueDays > 0)` (`labour-management.ts:40`), so late pay understates the retention cost of a large crew (stage 1/7). **Fix:** combine `resignationRisk` with the morale floor in the Night quit roll.

**CF-11 (Info, still-open) — no profitability result.** `README.md:3-5` and `lat.md/validity-evidence.md:11` state the shipped driver is unprofitable on all three fixed seeds after the machinery-NAV exploit was removed; no crew-specific 365-day reference exists. A probe that pays wages but has no revenue loop proves the penalty path, not crew profitability.

## How to fix (summary)

1. Clear payroll due markers on full payment. [CF-10]
2. Add crew-compliance alerts to observation; name payroll/compliance tools in the prompt cheat-sheet. [CF-5]
3. Use `resignationRisk` in the Night quit roll so late pay raises attrition. [CF-5/CF-9]
4. Publish a fixed-seed crew reference once economics are calibrated. [CF-11]
