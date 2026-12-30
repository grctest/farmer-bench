# Stage 1 — Orientation

Does the public surface expose APH history, the coverage ladder, the subsidy split
and the filing deadlines before the agent commits to a policy?

## Docs anchor

- `lat.md/information-programs.md#Insurance` — `enroll_insurance` derives APH, price, premium,
  subsidy and RMA deadlines from `calibrated-finance.ts#RMA_CROP_PROFILES`.
- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — coverage levels 0.5–0.85 pair
  base rates 0.04–0.105 with subsidies 0.67→0.38.
- `lat.md/finance-night.md#Insurance and payroll` — premium billing on the policy's `premiumDueDay`.
- `lat.md/compliance-trade.md#Compliance filings` — the eight published filing obligations,
  including the prevented-planting notice.

## Source authority

- `src/farmbench/tools/registry/observe.ts#observeToolEntries` → `get_insurance_status` (order 29).
- `src/farmbench/engine/insurance-engine.ts#RMA_INSURANCE_DEADLINES`,
  `#PREVENTED_PLANTING_EVENT_IDS`, `#INSURANCE_ADJUSTER_SERVICE`.
- `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES`, `#RMA_DEADLINES`,
  `#rmaDeadlineRunDay`.

## What works — runtime-probed (`seed 1`, day 1)

`get_insurance_status` on a fresh run returns:

- `rmaDeadlines`: `salesClosingDay 15`, `acreageReportDay 137`, `premiumDueDay 168`,
  `dec10CutoffDay 285` (already converted to run days by `rmaDeadlineRunDay`).
- `coverageBasis.coverageLadder`: `["65","75","80","85"]`.
- `coverageBasis.quotes[]`: per crop `projectedPriceCentsPerBu`, `harvestPriceCentsPerBu`,
  `aphBuPerAcre`, `premiumCentsPerAcreByCoverage`, `guaranteeBuPerAcreByCoverage`.
- `coverageBasis.policies[]`: `aph`, `guaranteeBuPerAcre`, `aphSource`, `aphHistoryYears`,
  `aphHistory`, `subsidyPct`, `subsidySource`, `premiumRateSource`.
- `policies[]`: the full persisted policy incl. `finalPlantingDay`, `salesClosingDay`,
  `acreageReportDay`, `premiumDueDay`, `dec10CutoffDay`, `premiumCents`, `subsidyPct`.

So coverage ladder, deadline set, per-crop APH constant and subsidy share are all visible in one
read. `enroll_insurance` additionally returns `finalPlantingRunDay` (92 for corn on seed 1), the
boundary the prevented-planting gate compares an event's start against.

## What is broken or missing for an AI agent

1. **The premium the agent sees in the payable wall is not the premium it will be charged.**
   After enrolling 20 acres of corn at 80% coverage, `get_insurance_status` reports
   `totalPremiumCents: 25700` and `subsidyPct: 0.48`, while `get_upcoming_obligations` reports the
   same premium as `13364` (`insuranceSubsidyCents(25700, 0.48)`); billing charges `25700`. An
   agent planning cash against the wall is 48% short on this line. (finding F1, Medium)
2. **`aphHistory` is always empty in a single 365-day run.** `harvestYieldsBefore` only reads
   `harvestLog` entries with `yearIndex < current`, and a fresh run starts at year 0 with no log,
   so `aphSource` is `rma_profile` and `aphHistoryYears` is 0 all season. APH history is observable
   as provenance only.
3. **The prevented-planting notice compliance obligation is inert.** `COMPLIANCE_FILING_REQUIREMENTS`
   declares `prevented_planting_notice` with no `dueDay` and no `dueDaysAfterApplication`.
   Consequently `complianceRequirements` skips it (`dueDay === undefined`), `sweepComplianceFilings`
   skips it, and `file_report report_type=prevented_planting_notice` throws inside
   `scheduledComplianceDueDay` and returns `VALIDATION_ERROR`. An agent can neither see nor file the
   notice obligation; the only real deadline is the `dec10CutoffDay` gate inside
   `claim_prevented_planting`. (finding F6, Low)
4. **`finalPlantingDay` is a Jan day-of-year on the policy but a run day everywhere else.** The status
   read exposes `finalPlantingDay: 151` for corn; the run-day equivalent (92) is only on the
   `enroll_insurance` response and in `claim_prevented_planting` data. Comparing a run day with 151
   is a silent 59-day error for an agent.
5. **The sales-closing day-15 opening is tight.** Enrollment is refused after run day 15
   (`DEADLINE_PASSED`), so an agent that spends its first phase exploring loses the year's cover. Not
   a bug, but an orientation fact the status read now makes visible via `rmaDeadlines`.

## Fixes

- Make the payable wall and billing read one premium field (findings #1).
- Give `prevented_planting_notice` a real due day or remove it from the published list (findings #6).
- Publish `finalPlantingRunDay` next to `finalPlantingDay` in `get_insurance_status`
  (`observe.ts` `coverageBasis.policies[]`).
