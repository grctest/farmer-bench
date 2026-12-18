# Stage 1 - Orientation

Can an AI agent starting a 365-day season see its APH history, coverage ladder, subsidy split and filing deadline before deciding anything?

## Tool surface the agent can reach

- `get_insurance_status` - registered in `src/farmbench/tools/registry/observe.ts#observeToolEntries` at order 29, phase `'*'` (`src/farmbench/tools/registry/observe.ts#get_insurance_status`, lines 1190-1299).
- `enroll_insurance` - `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` (lines 174-411).
- `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial` - same group (orders 23.2, 23.5, 23.6).
- `get_non_crop_insurance`, `enroll_non_crop_policy`, `renew_non_crop_policy`, `claim_non_crop_loss` - same group (orders 32-32.3).
- Supporting reads/mutations: `file_acreage_report` (`src/farmbench/tools/registry/finance.ts`, order 36.11), `file_report` (`src/farmbench/tools/registry/compliance.ts`, order 34), `arm_disaster_campaign` (`src/farmbench/tools/registry/events.ts`, order 5.07).

The `lat.md` contract this stage tests is `information-programs#Insurance` and `enterprise-economics#Upkeep, insurance, and lending`: status should expose the policy, the subsidy share and its own calendar.

## Clock, work orders and public surface

The world runs four phases per day (morning, afternoon, evening interactive; night non-interactive) over a 365-day crop year, 1,460 ticks (`lat.md/simulation.md#Phase clock`, `lat.md/glossary.md#Simulation terms`). Insurance mutations are `M/A/E`; Night settles finance in a fixed order (`lat.md/finance-night.md#Insurance and payroll`). The prevented-planting lens does not create a work order: the claim writes a scheduled payment item, and the only work-order interaction is that a `plant` order must *not* have succeeded on the claimed acres. The agent surface is the phase-gated registry (`lat.md/tools.md#Tool registry`), so the whole loop has to fit inside the 10-round morning/afternoon/evening budgets while Night does the settlement.

## What works

- The status tool is always available and returns the adjuster descriptor (`INSURANCE_ADJUSTER_SERVICE`), the calibrated RMA calendar (`RMA_INSURANCE_DEADLINES`: sales closing 74, acreage report 196, premium due 227, Dec 10 cutoff 344), every crop policy verbatim (including `finalPlantingDay`, `dec10CutoffDay`, `subsidyPct`, `aphHistoryYears` when present), decoded non-crop policies, active/hold flags and claim counts.
- Deadline alerts for sales closing, acreage report, premium due and Dec 10 are projected from the same calendar by `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (lines 705-758).
- Once a policy exists, the obligations wall shows the premium deadline with an amount, and `get_upcoming_obligations` builds it from `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` (line 191).
- Phase gating is correct: enrollment/claims are `M/A/E`; status is `'*'`.

## What is broken or missing for an AI agent

### S1-1 - `coverageBasis` falsifies APH provenance (Medium)

`get_insurance_status` hardcodes `aphHistory: []` and derives `aphSource` only from whether a calibrated profile exists:

- `src/farmbench/tools/registry/observe.ts#get_insurance_status` line 1284-1286: `aphSource: calibrated === undefined ? 'policy_term' : 'rma_profile'`, `aphHistory: []`.
- Line 1272: the note literally says *"APH is the catalog crop profile constant; no multi-year production history is modeled."*

That note is false as soon as `enroll_insurance` derives APH from harvest history: `src/farmbench/tools/registry/insurance.ts#enroll_insurance` lines 360-370 call `harvestYieldsBefore` + `aphYieldFromHistory` and lines 399-401 stamp `aphHistoryYears`. The raw policy row in the same response does spread `aphHistoryYears`, so the response contradicts itself. An agent cannot tell whether its APH came from history or the catalog profile, which is exactly the provenance this lens is about.

**Fix:** project `aphSource` from `policy.aphHistoryYears === undefined ? 'catalog_profile' : 'harvest_history'`, publish the retained per-year yields (or at least the count and mean) from the same `harvestYieldsBefore` call, and delete the hardcoded note. Add the fields to `InsurancePolicy` if they are not already persisted.

### S1-2 - Three acreage deadlines and two sales-closing deadlines disagree (Medium)

| Surface | Day | Source |
|---|---|---|
| `get_insurance_status.rmaDeadlines.acreageReportDay` | 196 | `src/farmbench/engine/calibrated-finance.ts#RMA_DEADLINES` |
| `file_acreage_report` hard reject | 137 | `src/farmbench/tools/registry/finance.ts#file_acreage_report` line 1979 via `FSA_ACREAGE_REPORT_DEADLINE_DAY` |
| Compliance requirement `acreage_report` | 137 | `src/farmbench/engine/compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS` |
| `RMA_DEADLINES.salesClosingDay` / `enroll_insurance` | 74 | `calibrated-finance.ts#RMA_DEADLINES` |
| Compliance requirement `insurance_sales_closing` | 15 | `compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS` |

An agent that trusts the insurance status calendar will file its acreage report after day 137 and receive `DEADLINE_PASSED`; a normal enrollment on day 20 can never satisfy the day-15 sales-closing filing (see S1-4). This is an orientation trap, not a deep physics bug, but it costs the agent the whole insurance year.

**Fix:** pick one acreage deadline (the enforced one, 137) and publish it from `FSA_ACREAGE_REPORT_DEADLINE_DAY` in `get_insurance_status`; align the `insurance_sales_closing` compliance due day with `RMA_DEADLINES.salesClosingDay` or rename it as a separate production report.

### S1-3 - Status does not publish the subsidy split (Medium)

`get_insurance_status` publishes `subsidyPct` per policy and `totalPremiumCents` as the sum of `policy.premiumCents` (lines 1261-1264), but never the federal subsidy cents or the farmer-paid cents. The two numbers that actually matter at cash time are computed elsewhere:

- Billing: `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight` lines 82-85 (`insuranceSubsidyCents(policy.premiumCents, policy.subsidyPct)`).
- Payable wall: `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` line 191.

So the "total premium" an agent reads is not the cash it will owe (see Stage 3). The status is also the only insurance-specific read, so the split is effectively invisible.

**Fix:** publish `grossPremiumCents`, `federalSubsidyCents` and `farmerPaidPremiumCents` per policy and in the totals, computed by the same helper billing uses, and label `totalPremiumCents` with its basis.

### S1-4 - Year-end crop indemnity is silently voided unless a day-15 compliance marker exists (High)

`src/farmbench/engine/insurance-engine.ts#coverageVoidForFilings` (lines 1181-1200) iterates `COVERAGE_VOIDING_FILING_IDS` = `['acreage_report', 'insurance_sales_closing']` (lines 1162-1165) and voids the indemnity when the filed day is missing or later than the requirement's due day. `insurance_sales_closing` has due day 15 (`src/farmbench/engine/compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS`, lines 65-72), but:

- no tool writes `filed:insurance_sales_closing:<day>` automatically - `enroll_insurance` does not, and a grep across `src/` finds only the declaration, the void list and two alert references;
- the only writer is the generic `file_report` tool (`src/farmbench/tools/registry/compliance.ts`, lines 551-618), which an agent must discover and call before day 15;
- `src/farmbench/engine/compliance.ts#complianceFiledDay` (lines 201-268) only year-scopes `acreage_report`, so a single filing in year 0 satisfies every later year.

A normal agent that enrolls by the real sales-closing day (74) and files its acreage report will still lose the entire year-end crop indemnity with `INSURANCE_COVERAGE_VOID`, and the late-filing sweeper posts no penalty or visible notice for this requirement (zero daily penalty and cap), so the failure only appears at day 365.

**Fix:** record the `insurance_sales_closing` compliance marker inside `enroll_insurance` (using the policy's own sales-closing day), year-scope every compliance marker in `complianceFiledDay`, and align the requirement's due day with `RMA_DEADLINES.salesClosingDay` (74). If the day-15 production report is the real obligation, give it its own id and keep it out of the coverage-void list.

## What an agent can do today

Orientation is possible but misleading: the agent can discover the policy, the calendar and the claim tools, and can file acreage, enroll and claim. It cannot see an honest APH source, the real cash premium, or a single consistent deadline set. That does not dead-end the loop, but it systematically misinforms the planning that precedes it.
