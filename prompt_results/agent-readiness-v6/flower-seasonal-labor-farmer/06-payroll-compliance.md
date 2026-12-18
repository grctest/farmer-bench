# Stage 6 — Payroll and compliance (`pay_payroll`, `file_labour_compliance`, `set_workers_comp`)

**Configuration for every row below:** seed `1` (recorded, not executed) · ruleset `realism_v1` · opening `standard`/`CANONICAL_OPENING_ID` (no employed hands; no wages payable) · active domains `farm, machinery, storage` · horizon 365 days / 1,460 ticks · runtime **not re-probed**.

## Stage verdict: Fully functional (source-verified wiring; no runtime success claim)

Payroll is two-phase and single-shot: Night accrues settled pay to `wagesPayableCents`, quotes the compounding late penalty and comp premium, and posts injury claims; `pay_payroll` is the one cash debit and a same-day call draws down each hand's accrual so Night cannot re-bill it. Employment filings publish as `labour:<id>` rows with hard day-60/90/120 deadlines and immediate lateness pricing. Workers' comp coverage flags are persisted per seam and change the farm-paid share of a claim. Deadline alerts and notices are live. No open finding is attributed to this stage.

## Evidence matrix

| Check | Public tool / schema | Registration & availability | Handler → engine mutation | Night caller | Observation / alert | Exact source symbol | Evidence class | Gate |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Single payroll debit | `pay_payroll(amountCents?)` | `laborPayrollToolEntries` order 49.9, M/A/E | refuses no wages/overpay; debits `labor`, credits `cash`; premium to `insurance`; draws down `payAccruedCents` | Night accrues wages to `wagesPayableCents` | result cost/premium lines | `tools/registry/labor-payroll.ts#pay_payroll:19-70`; `engine/labor-system.ts#createLaborSystem:967-1145`; `engine/labour-management.ts#payrollDepositCents:91-102` | source-verified | Pass |
| Compounding late penalty | no direct tool | pure helper | `payrollPenaltyCents = round(overdue × ((1+0.02)^days − 1))`; `PAYROLL_DEADLINE_DAYS = 7` | Night quotes and assesses once | `PAYROLL_LATE_PENALTY` notice, `payroll:<year>` deadline | `engine/labour-management.ts#payrollPenaltyCents:770-783`, `#PAYROLL_DEADLINE_DAYS:572`; `engine/observe-alerts.ts:913-922` | source-verified | Pass |
| Workers' comp cost / coverage | `set_workers_comp(workerId, covered)` | `laborPayrollToolEntries` order 227, M/A/E | writes `workersCompCovered` on the seam | Night uses `workersCompFarmCostCents(claim, covered)` and `workersCompPremiumCents(wages)` | result shows coverage and premium | `tools/registry/labor-payroll.ts#set_workers_comp:227`; `engine/labour-management.ts#workersCompFarmCostCents:825-834`, `#workersCompPremiumCents:786-791` | source-verified | Pass |
| Employment filings | `file_labour_compliance(filingId)` | `complianceToolEntries` 96, M/A/E | `fileLabourFiling` records the filing and prices lateness immediately | `advanceLabourComplianceNight` charges bounded once-per-year follow-up on late records | `labour_filing:<id>:<year>` deadlines → `file_labour_compliance` | `tools/registry/compliance.ts#file_labour_compliance:930-956`; `engine/labour-compliance.ts#fileLabourFiling`, `#advanceLabourComplianceNight:376`; `engine/observe-alerts.ts:894-912` | source-verified | Pass |
| Filing requirements in status | `get_labour_compliance_status`, `get_nmp_status` | `'*'` / compliance entries | read-only; builds rows from persisted filings, obligations and violation records | — | `complianceRequirements` rows name source record and enabling tool | `tools/registry/compliance.ts#get_labour_compliance_status:991`; `engine/compliance.ts#complianceRequirements`; `engine/labour-compliance.ts#LABOUR_FILING_IDS` | source-verified | Pass |
| Reserve bond / overtime | `set_labour_reserve` | labor.ts 1524 | `setLabourReserve` writes on-call heads and bond; reserve hours 2/head | Night `resolveNightEmergency` charges overtime draws, never comp claims | `labourReserveObservation` | `tools/registry/labor.ts#set_labour_reserve:1524`; `engine/workforce.ts#reserveHoursForState:910`; `engine/observe-alerts.ts#labourReserveObservation:4390` | source-verified | Pass |

## Full trace

**Exposed.** All five tools are single registered entries; handler keys (`amountCents`, `workerId`, `filingId`, `covered`, `onCallHead`, `bondCents`) are in the generated fallback/validation surfaces. There is no duplicate `pay_payroll` registration.

**Reachable.** `pay_payroll` needs positive `wagesPayableCents`, which only arises after a hire and a worked day; `set_workers_comp` needs a worker; filings need a valid `LABOUR_FILING_ID`. The opening observation/deadline wall points at `hire_worker` first, so the sequence is discoverable.

**Executed.** `pay_payroll` validates amount ≤ payable, checks the union-rep block, computes the covered-hand premium, posts the debit and credits, and sets `finance.cashCents` from the ledger (`labor-payroll.ts:25-70` and following). The Night pass accrues pay, quotes late penalties, posts one comp claim per injury through insurance/cash, and writes the unpaid-payroll notice when `wagesPayableCents > 0` (`labor-system.ts:967-1145`). Filings price lateness at call time (`labour-compliance.ts#fileLabourFiling`).

**Effective.** Money moves once: the same-day accrual drawdown prevents a second Night payable, and the ledger is the cash authority (`lat.md/machinery-labor.md` §Labor; `engine/ledger.ts#postLedgerEntry:150`). `payrollPenaltyCents` compounds, so a second late week costs more than the first; `resignationRisk = fatigue/100 + 0.25 if pay late` makes lateness a real retention lever (`engine/crew-morale.ts#resignationRisk:13`). PPE and coverage change measured claim cost (stage 5).

**Observable and recoverable.** Deadlines for payroll and all three labor filings are published through `domainObservationAlerts`/`namedDeadlines`; `crewPayRampProjection` discloses accrued/withheld pay, overdue days and assessed penalty (with the minor phase-label drift tracked as FSL-08). Rejections name `borrow_operating_line` or the correct filing tool and leave state unchanged.

**Settled and durable.** All postings are balanced `postLedgerEntry` calls; `assertLedgerBalanced` and the invariant hub check cash/ledger parity every validated tick.A late penalty is stamped, not recomputed from a mutable caller value. Filing requirements disappear from the status list once the persisted record exists.

**Repeatable and economical.** Second payroll calls with no payable are refused (`VALIDATION_ERROR`), not silently re-charged. A second season's filings are crop-year scoped, so a prior-year report cannot suppress a new obligation. No season run was probed; the cost leakage here is bounded and state-derived.

## Findings at this stage

None. `crewPayRampProjection`'s wrong `phase` argument (FSL-08) is an observation-only drift recorded in `findings-and-fixes.md`; it does not affect payroll settlement.
