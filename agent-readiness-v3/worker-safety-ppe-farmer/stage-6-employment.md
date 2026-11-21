# Stage 6 — Employment

Intended behavior: minimum-wage and guest-worker filings have published deadlines and daily penalties; late filings are priced at filing time and followed up once per year at Night; workers-comp premiums and claims price the cost of employing a crew. The intent is in `lat.md/compliance-trade.md#Employment compliance and PPE` and `lat.md/machinery-labor.md#Hiring, morale, and comp`.

## What works now

- **Filing requirements are published.** `LABOUR_FILING_REQUIREMENTS` sets `minimum_wage_report` due day 60 (1500c/day, cap 45000c) and `guest_worker_plan` due day 120 (2000c/day, cap 50000c) (`src/farmbench/engine/labour-compliance.ts:36-53`). Everyone is assumed of full working age, so there are no child-labour duties (`:13-22`).
- **`file_labour_compliance` is exposed, reachable and functional.** Tool at `src/farmbench/tools/registry/compliance.ts:714-735`; it calls `fileLabourFiling` (`src/farmbench/engine/labour-compliance.ts:126-211`), which rejects unknown/duplicate/cap-exceeded filings, computes `lateDays` and `penaltyCents` via `compliancePenaltyCents`, posts a `fines`/`cash` ledger entry when late, and stores the record. Seed-1 probe: filing on day 1 returned `OK {"filingId":"minimum_wage_report","penaltyCents":0}`.
- **Late filings are followed up at Night, bounded once per year.** `advanceLabourComplianceNight` charges another dated penalty on late records and marks the year in `penalizedYears` so it fires at most once per year (`src/farmbench/engine/labour-compliance.ts:214-264`). It is called inside the Night labor pass (`src/farmbench/engine/labor-system.ts:554,597`), so it is not a dead helper.
- **Workers-comp premiums are real and posted.** `workersCompPremiumCents(payrollCents)` prices cover (`src/farmbench/engine/labour-management.ts:742-748`); `labor-payroll.ts:55-59` includes it in the quoted pay run, and the Night pass publishes `compPremiumCents` on the worked-fields summary (`src/farmbench/engine/labor-system.ts:889`).
- **Workers-comp claims price injuries and settle at Night.** `workersCompClaimCents(severity, dailyWageCents, daysLost)` adds scheduled medical plus wage replacement, and `workersCompFarmCostCents` charges the deductible when covered or the full schedule when uncovered (`src/farmbench/engine/labour-management.ts:750-791`). The Night pass turns worker injuries into `compClaims` and posts the farm cost (`src/farmbench/engine/labor-system.ts:607-710,788-837`). The docs' claim that uncovered claims cost more than the premium on average is asserted by a market test.
- **Coverage is an agent decision.** `hire_worker` accepts `workersComp`/`workersCompCovered`, and `set_workers_comp`-style actions write it to the worker seam (`src/farmbench/tools/registry/labor.ts:266-277`, `src/farmbench/tools/registry/labor-payroll.ts:185-201`).

## What is broken or missing now

- **Filing deadlines are not in the daily observation.** `namedDeadlines` omits `LABOUR_FILING_REQUIREMENTS` (`src/farmbench/engine/observe.ts:1608-1764`); `get_labour_compliance_status` returns static `dueDay` values but no `daysUntil` or urgency flag (`src/farmbench/tools/registry/compliance.ts:767-783`). An agent that does not proactively call the status tool will miss day-60/day-120 deadlines; there is no `file_labour_compliance` nudge in `get_safety_status` or `buildObservation`. Finding **WSP-3**.
- **A late filing is charged twice.** `fileLabourFiling` charges `penaltyCents` immediately (`src/farmbench/engine/labour-compliance.ts:157-182`) and `advanceLabourComplianceNight` recharges the same `clock.day - dueDay` amount on the first Night after filing (`:230-249`). This matches the docs' "immediately priced and a bounded once-per-year follow-up", so it is intended behavior, but the doubling is not explained in the `file_labour_compliance` tool description (`src/farmbench/tools/registry/compliance.ts:718-719`). Info-level documentation gap.
- **No filing is required to employ.** The agent can hire and pay workers on day 1 without either filing; the engine compensates only through lateness penalties after the due day, not through a gate. Info-level; consistent with the "filings are priced obligations, not gates" design.

## Exact fixes

- Add `LABOUR_FILING_REQUIREMENTS` deadlines to `namedDeadlines` with `enablingTool: 'file_labour_compliance'` (`src/farmbench/engine/observe.ts:1608-1764`, after the compliance-filing loop at `:1749-1764`), and add `daysUntil` per filing to `get_labour_compliance_status` (`src/farmbench/tools/registry/compliance.ts:767-783`).
- Clarify the `file_labour_compliance` description that late filings pay an immediate penalty **and** one bounded follow-up at Night (`src/farmbench/tools/registry/compliance.ts:718-719`).

**Stage verdict:** exposed, reachable, functional; both filings and comp premiums/claims settle real cash. The only gap is proactive deadline visibility. See WSP-3.
