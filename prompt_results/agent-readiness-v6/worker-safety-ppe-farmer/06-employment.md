# Stage 6 - Employment

Persona files employment paperwork on time and manages payroll and workers comp. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| `file_labour_compliance` | `src/farmbench/tools/registry/compliance.ts:921-950` | `filingId`/`filing_id`; closed filing ids |
| `pay_payroll` | `src/farmbench/tools/registry/labor-payroll.ts:15-...` | pays down `wagesPayableCents`, charges the 6% comp premium on covered share |
| `get_labour_compliance_status` | `compliance.ts:982-1032` | requirements, filings, PPE, obligations, liability previews |
| Filing engine | `src/farmbench/engine/labour-compliance.ts#fileLabourFiling` (`267-372`), `#advanceLabourComplianceNight` (`375-483`) | - |
| Payroll deadline | `src/farmbench/engine/labor-system.ts:1083-1129`, `src/farmbench/engine/finance/payroll-night.ts` | 7-day deadline, compounding quote, finance posts the fee |
| Comp premium/claim | `src/farmbench/engine/labour-management.ts#workersCompPremiumCents` (`792-797`), `#workersCompClaimCents` (`804-823`), `#workersCompFarmCostCents` (`831-840`); claims posted in `labor-system.ts:1036-1082` | 6% premium, 5,000c deductible |

Filing requirements (`labour-compliance.ts:51-73`): `minimum_wage_report` due day 60 (1,500c/day, cap 45,000c), `guest_worker_plan` day 120 (2,000c/day, cap 50,000c), `pesticide_applicator_filing` day 90 (2,000c/day, cap 60,000c).

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | filing ids closed and named in the tool description; `filing_id` survives schema narrowing | pass | `LABOUR_FILING_IDS`, `mutationToolArgKeys` | source-verified |
| Reachable | one filing per id per year; 30-record cap; cash unchecked | pass | `fileLabourFiling` (`288-312`) | source-verified |
| Executed | late penalty posted at filing and a record persisted | pass | `320-371` | source-verified |
| Effective | lateness priced from the current year's day only | partial - a filing in a later year is priced as early (`lateDays = max(0, day - dueDay)`, no year term), while the prior year was charged at Night | `301` | source-verified |
| Effective | follow-up and never-filed penalties have one authority | **fail** - labour and finance both price the annual unfiled obligation with the same marker but different amounts (WS-15, Medium) | `advanceLabourComplianceNight` (`411-461`) vs `finance/payroll-night.ts:34-90` | source-verified |
| Effective | penalty cap respected across charges | **partial** - the follow-up remainder compares against the remaining penalty, so prior + follow-up can exceed `penaltyCapCents` | `399-402` | source-verified |
| Effective | payroll deadline and compounding penalty | pass | `labor-system.ts:1083-1104`, `payrollPenaltyCents` (`labour-management.ts:776-...`), `payroll-night.ts` | source-verified |
| Effective | comp premium charged and claim covered at deductible | pass, coverage defaults to true for every hand | `labor-payroll.ts:67-101`, `labor-system.ts:876,1036-1078` | source-verified |
| Observable | filings, obligations and previews published | pass | `compliance.ts:992-1028` | source-verified |
| Settled | balanced postings, once per year via markers/`penalizedYears` | pass within each authority | markers `labour_filing_unfiled:*`, `penalizedYears` | source-verified |
| Durable | records capped and validated by invariants | pass | `invariants-extra.ts:392-421` | source-verified |

## Trace

1. **Filing.** The handler validates the id and calls `fileLabourFiling`. It refuses `RECORD_CAP_EXCEEDED` (30 filings) and `ALREADY_FILED` (same id + year), computes `lateDays`, subtracts any prior Night charge recorded as an obligation, posts the remaining penalty to `fines`/`cash`, and appends a record.
2. **Night, labour pass.** `advanceLabourComplianceNight` returns early when no `labourCompliance` seam exists. Otherwise it charges each late filing's follow-up remainder once per year (`penalizedYears`) and, for each never-filed requirement past its due day, charges the full compounding penalty once per year, pushes `labour_filing_unfiled:<year>:<id>` into `programsState.applications`, and files a `LABOUR_FILING_OVERDUE` notice.
3. **Night, finance pass.** `payrollPenaltyNight` runs after labour (`CANONICAL_SYSTEM_ORDER`, `tick.ts:33-50`) and repeats the same never-filed loop: same marker, but it charges only `labourFollowUpPenaltyCents` (2-4 days of the daily rate) and files `LABOUR_FILING_UNFILED`. When the labour seam exists, the labour pass already set the marker, so finance is dead. When the seam is absent, labour returned early and finance is the only charge - a much smaller one.
4. **Filing after the finance charge.** The finance pass does not write an obligation record, so a later `fileLabourFiling` sees `priorChargedCents = 0` and charges the full late penalty again.
5. **Payroll.** `pay_payroll` validates the amount against `wagesPayableCents`, blocks on a union-rep consultation, computes the premium from the covered share, checks cash for wages + premium, posts `labor`/`cash` and `insurance`/`cash`, draws down each worker's accrual, and reduces the payable. The Night pass ages the due date and quotes the compounding penalty; finance posts the incremental fee (`payroll-night.ts`).
6. **Workers comp.** An injury at Night produces a claim priced by severity, daily wage and days lost. A covered hand costs the farm `min(5,000c, claim)`; an uncovered hand costs the full claim. Coverage is a per-worker seam that defaults to true (`labor-system.ts:876`, `labor-payroll.ts:69`), and the premium is charged when payroll is paid.
7. **Ledger/NAV.** Fines, payroll and comp post balanced two-entry lines; no NAV bucket is touched.

## Notes

- The never-filed obligation is charged at two different prices depending on whether any labour-compliance action happened earlier: an agent that never touches PPE or filings pays only the small follow-up via finance, while an agent that files one record pays the full compounding penalty on the others via labour.
- Comp coverage defaults to covered for every hand, so the premium is opt-out rather than opt-in; claims settle at the deductible unless a hand is explicitly set uncovered.
