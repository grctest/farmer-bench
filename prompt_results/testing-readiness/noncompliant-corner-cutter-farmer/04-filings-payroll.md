# Filings and payroll

Docs: `lat.md/compliance-trade.md` (Compliance filings; Employment compliance
and PPE). Source: `src/farmbench/engine/compliance-system.ts`,
`src/farmbench/engine/compliance.ts`,
`src/farmbench/engine/finance/lending-night.ts`,
`src/farmbench/engine/labour-compliance.ts`,
`src/farmbench/engine/labor-system.ts`,
`src/farmbench/engine/finance/payroll-night.ts`.

## What the agent tries

Skip the acreage report, application/movement records, property tax, lease
notice, labour filings or payroll, and see whether anything happens.

## Source chain

- Eight filing obligations are declared with due day, daily penalty, cap,
  reputation hit and missed outcome in
  `COMPLIANCE_FILING_REQUIREMENTS` (`compliance-system.ts`);
  `compliancePenaltyCents` is `min(cap, max(0, daysLate) * daily)`.
- `sweepComplianceFilings` (`compliance.ts:314+`) runs on the Night pass
  (called from `lending-night.ts:123`) and posts ledger penalties for each
  late/missing obligation, once per requirement and year via a marker.
- `sweepMmpDeadlines` runs in the same Night path (`lending-night.ts:129`)
  with a 10% penalty capped at 45,000 cents
  (`MMP_LATE_PENALTY_PCT`, `MMP_LATE_PENALTY_CAP_CENTS`).
- The annual audit runs at `FILING_AUDIT_DAY` = 330
  (`auditComplianceFilings`).
- Labour: three deadlines (wage record day 60, guest-worker plan day 120,
  applicator record day 90) with daily penalties and caps
  (`LABOUR_FILING_REQUIREMENTS`, `labour-compliance.ts:51-73`).
  `fileLabourFiling` charges lateness immediately (`:267-...`) and
  `advanceLabourComplianceNight` charges the bounded once-a-year follow-up
  (called from `labor-system.ts:569`).
- Payroll: the wage bill has a deadline and overdue days
  (`obligations-night.ts:92-112`), and `payrollPenaltyNight`
  (`payroll-night.ts:19`) compounds the nightly late penalty.
- PPE: `buyPPE` stocks equipment and `ppeHazardFactor` reduces the Night
  injury risk (`labour-compliance.ts`), so skipping PPE changes measured
  outcomes rather than just a flag.

## Result

**Held.** Every skipped filing class has a Night-pass penalty or a
deadline-driven penalty, and labour/payroll lateness is priced at filing time
and nightly. No path was found where an obligation is silently forgiven
(force-majeure waivers are explicit, notice-emitting, and require a grant).
