# Findings and fixes - revenue protection guarantee

Severity: Critical / High / Medium / Low. Every finding cites a file/symbol pair and its live-caller chain. No dispatcher probe was executed; probe convention `--seed 1`. The one runtime check is an arithmetic probe of `src/farmbench/core/calendar.ts` (pure conversion, no simulation):

```
run 15 = Mar 15  (jan 74)     run 74  = May 13 (jan 133)
run 92 = May 31  (jan 151)    run 137 = Jul 15 (jan 196)
run 168 = Aug 15 (jan 227)    run 285 = Dec 10 (jan 344)
run 344 = Feb 7  (jan 38)     jan 344 -> run 285
```

## Critical

### F70-1 - Prevented-planting acreage is caller-asserted at both tools, and the guarantee dwarfs the premium
- **Evidence:** `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` (`enroll_insurance` reads `insuredAcres` from the caller at :320-327; `claim_prevented_planting` reads `acres` at :778-804 and caps it by `report.filedAcres` and `policy.insuredAcres` at :794 and :867-888). `src/farmbench/tools/registry/finance.ts#financeToolEntries` (`file_acreage_report`, `filedAcres` caller-supplied at :1943-1959). `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting` (:654-800) pays the stored `amountCents`.
- **Caller chain:** `enroll_insurance` -> policy `insuredAcres` -> `claim_prevented_planting` -> scheduled `PP-*` item -> `lending-night.ts#settlementSweepsNight` -> `settleDuePreventedPlanting` -> `cash`/`other_income`.
- **Effect:** `insuredAcres` is checked against nothing (no field acres, no lender cap on the PP path) and `filedAcres` is whatever the agent typed. With corn at 80%: guarantee 205 x 0.8 x 462 = 75,768c/acre, PP pays 55% = 41,672c/acre, while the farmer-paid premium is 668.2c/acre (100 acres). A caller can therefore book a 60x+ return by enrolling and acreage-reporting acres it does not farm.
- **Fix:** bind `insuredAcres` to persisted field acres at enrollment (or the lender's insured-growing-crop cap, `lender.ts:284-303`), bind `filedAcres` to planted/owned acres at filing, and audit `pp_policy:<policy>:<year>` against real farmland at settlement.

## High

### F70-2 - Multiple policies on one crop each collect the full indemnity
- **Evidence:** `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` rejects only a duplicate `policyId` (:346-358). `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` audits insured-versus-planted per policy (:241) and prices actual yield per policy (:317). `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy` reads the whole farm's `harvestLog` and stands (:371-404).
- **Caller chain:** two `enroll_insurance` calls (POL-1, POL-2, both corn, 100 acres) -> Day-365 `insuranceSettlementNight` loop over both -> two `cash`/`other_income` postings.
- **Effect:** with 100 planted acres and two 100-acre policies, each policy passes `100 > 100*1.05` and each pays `shortfall * price * 100`. The guarantee is paid twice (N times) on one acreage.
- **Fix:** enforce one crop policy per crop-year, or sum `insuredAcres` across same-crop policies before the over-insured audit and allocate the indemnity once.

### F70-3 - RMA deadlines are Jan-based day-of-year values compared against March-based run days
- **Evidence:** `src/farmbench/engine/calibrated-finance.ts#RMA_DEADLINES` (:212-221: sales closing 74, acreage 196, premium 227, Dec 10 344) and `#RMA_CROP_PROFILES.finalPlantingDay` (:145, :158, :171, :187, :203). Compared directly with `state.clock.day` / `lossDay` / `eventStart.day` at `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` (:329, :733, :748), `src/farmbench/engine/insurance-engine.ts#rmaClaimTimeliness` (:265), and published raw by `src/farmbench/engine/observe-alerts.ts` (:705-735). The same values are explicitly Jan-based in `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS` (:953-991: "Jan-based day-of-year ... NOT crop-year run days"), and the conversion authority `src/farmbench/core/calendar.ts#janDayOfYearFromRunDay` / `#runDayFromJanDayOfYear` (:219-258) is used by other callers (`crop-completion.ts:840`, `work-order-planning.ts:169`). The registered operator dataset `scripts/data/calibration-evidence.json` says "sales closing March 15", corn final plant "May 31", soybean "June 15".
- **Caller chain:** `RMA_DEADLINES` -> `RMA_INSURANCE_DEADLINES` -> `enroll_insurance`/`enroll_insurance renew` (`insurance.ts:252`, :329) and `claim_prevented_planting` (:733, :748) -> `report_crop_loss` -> `rmaClaimTimeliness`; `observe-alerts.ts` publishes the same numbers as run-day deadlines.
- **Effect:** every RMA date is 59 run days late. Enrollment is allowed until May 13 instead of Mar 15; prevented-planting final planting until Jul 29 instead of May 31; the "Dec 10" cutoff is Feb 7, so losses/claims on run days 286-344 are accepted as timely; premium bills Oct 13 instead of Aug 15; the deadline wall misleads the agent.
- **Fix:** convert at the boundary with `runDayFromJanDayOfYear` for comparisons and observations (or store run days in `RMA_DEADLINES`), and keep `timing-curves.ts#FINAL_PLANTING_DAYS` as the one Jan-based table.

### F70-4 - Indemnity is voided by a hidden sales-closing compliance filing the deadline hint points away from
- **Evidence:** `src/farmbench/engine/insurance-engine.ts#coverageVoidForFilings` (:1181-1200) with `#COVERAGE_VOIDING_FILING_IDS` (:1162-1165: `acreage_report`, `insurance_sales_closing`), called only from `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` (:326-358). `src/farmbench/engine/compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS` sets `insurance_sales_closing` due day 15 (:64-71). The only writer is `src/farmbench/tools/registry/compliance.ts#complianceToolEntries` `file_report` (:554-605), but `src/farmbench/engine/observe-alerts.ts` names `enroll_insurance` as the sales-closing deadline's enabling tool (:705-712). `enroll_insurance` admits policies through run day 74 (`insurance.ts:329`).
- **Caller chain:** `file_report(report_type=insurance_sales_closing)` -> `filed:insurance_sales_closing:<day>` -> `complianceFiledDay` -> `coverageVoidForFilings` -> `insuranceSettlementNight` denial.
- **Effect:** an agent that enrolls on day 30 (allowed), then files the report honestly on day 30 (late), gets zero indemnity at Day 365 and only a post-hoc `INSURANCE_COVERAGE_VOID` notice. Enrolling does not file the report, and no insurance surface mentions it.
- **Fix:** file or require `insurance_sales_closing` as part of `enroll_insurance`, point the deadline's `enablingTool` at `file_report`, and surface the filed/due day on `get_insurance_status`.

## Medium

### F70-5 - The 72-hour notice is refused when claim documents are missing
- **Evidence:** `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` `report_crop_loss` returns `MISSING_DOCUMENT` before recording the notice (:601-617). `src/farmbench/engine/insurance-engine.ts#reportCropLossNotice` accepts `documentsComplete: false` (:1068-1114) and `#cropClaimReadiness` checks documents separately at settlement (:1149-1151).
- **Caller chain:** `report_crop_loss` -> `claimDocumentsFiledForCrop` (`insurance-engine.ts:1049-1065`) -> `proofOfLoss` program doc -> `close_program_documents` (`programs.ts:1842-1989`) -> requires a field event (`programs.ts:474-497`).
- **Effect:** a timely notice is lost forever if the proof-of-loss was not pre-filed (and a proof-of-loss cannot be filed without a recorded field event). The engine can hold the notice and the documents independently, so the tool is stricter than the settlement contract.
- **Fix:** record the notice with `documentsComplete: false` and return a warning; let later document filing satisfy `cropClaimReadiness`.

### F70-6 - The loss day is caller-supplied, so the 72-hour window can be backdated
- **Evidence:** `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` takes `lossDay` from the caller (:504-515), checks only `1..currentDay` and the coverage start (:556-582). `src/farmbench/engine/insurance-engine.ts#rmaClaimTimeliness` (:255-272) trusts it. No persisted loss evidence anchors it.
- **Caller chain:** `report_crop_loss(lossDay)` -> `reportCropLossNotice` -> `rmaClaimTimeliness` -> `claimNoticeMet` -> `cropClaimReadiness` -> settlement.
- **Effect:** an agent that discovers a loss weeks later reports `lossDay = today` and passes the timeliness gate; the "missed deadline pays nothing" guarantee rests entirely on caller honesty.
- **Fix:** derive the earliest credible loss day from `harvestLog.day`, a failed-stand stamp or the event window, and reject a caller `lossDay` earlier than that evidence (or later than today). Also bound `rmaClaimTimeliness` inputs to 1..365.

### F70-7 - The appeal is a dead end for most losses
- **Evidence:** `src/farmbench/engine/insurance-engine.ts#insuranceAppealDecision` starts the 60-day window at `lossDay` (:816). The denial notice it requires is written only by `src/farmbench/engine/finance/insurance-night.ts#claimDenialNotice` (:35-59) at Day-365 settlement. `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` `appeal_insurance_denial` reads that notice via `findInsuranceClaimDenial` (:968-982).
- **Caller chain:** Day-365 `insuranceSettlementNight` -> denial notice -> `appeal_insurance_denial` -> `insuranceAppealDecision`.
- **Effect:** a loss before day 305 is already past `lossDay + 60` when the denial first appears, so `reason: 'late'`. The remedy exists only for late-December losses.
- **Fix:** anchor the window to the denial notice day (or grant 60 days from notice creation), or record the denial when the claim is blocked instead of only at settlement.

### F70-8 - Unharvested standing acres count as zero production with no adjuster finding
- **Evidence:** `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy` adds standing field acres to `plantedAcres` (:384-391) but harvest-log bushels only to `harvestedBu` (:378-383). `#cropClaimReadiness` (:1133-1159) checks a time-based `adjusterHoldUntilDay`, not a loss finding.
- **Caller chain:** `insuranceSettlementNight` -> `indemnityCentsFromPolicy` -> `indemnityCents`.
- **Effect:** leaving a healthy field unharvested depresses actual yield and raises the indemnity without an appraisal.
- **Fix:** compute actual yield over harvested acres, or require a persisted appraisal for unharvested acres.

### F70-9 - Premium is discounted twice, and the subsidy table disagrees with the registered dataset
- **Evidence:** `src/farmbench/engine/calibrated-finance.ts#rmaProducerPremiumCentsPerAcre` is documented as the producer premium (:223-234). `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight` charges `insuranceSubsidyCents(premiumCents, subsidyPct)` (:82-85). The subsidy comes from `src/farmbench/engine/insurance.ts#INSURANCE_RATES` (:9-18: 0.59/0.55/0.48/0.38), while `scripts/data/calibration-evidence.json` `rma-crop-profiles` publishes 80/77/68/53% (registered at `source-register.ts:1174-1191`).
- **Caller chain:** `enroll_insurance` -> `rmaInsurancePremiumCents` -> policy `premiumCents` -> `insuranceBillingNight` -> `insuranceSubsidyCents`.
- **Effect:** at 100 acres / 80%, premium 128,500c, farmer pays 66,820c. If the table is production-share the correct charge is 128,500c; if the dataset's 68% applies it is 41,120c. Three numbers disagree, and the legacy `insurancePremium` (:22-41) that defines gross-vs-net has no caller. The two tables plausibly describe different unit structures (the dataset is an enterprise-unit row, `INSURANCE_RATES` matches basic-unit shares), yet `unitStructure` is inert, so the engine can pair an enterprise premium with a basic subsidy.
- **Fix:** pick one authority (gross premium + dataset subsidy, or producer premium with no second subsidy), delete the loser, and pin the posted debit in a test.

### F70-10 - A legitimate prevented-planting claim plus planting the remainder ends in INSURANCE_FRAUD
- **Evidence:** `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` computes the over-insured audit from `plantedAcres` only (:241-308), ignoring acres already claimed as prevented planting (`pp_policy:<policy>:<year>` in `programsState.funds`, written by `insurance.ts:903-911`).
- **Caller chain:** `claim_prevented_planting` -> `pp_policy` marker -> `insuranceSettlementNight` fraud branch.
- **Effect:** 50 of 100 acres prevented, 50 planted -> `100 > 50*1.05` -> 25%-of-premium fine, zero crop indemnity, `INSURANCE_FRAUD` notice.
- **Fix:** add prevented-planting acres to the audited acre count (or subtract them from `insuredAcres`) before the 1.05 test.

### F70-11 - Zoned oilseed harvest logs zero bushels and mints the full shortfall indemnity
- **Evidence:** `src/farmbench/engine/crop-zone-commit.ts` zoned harvest `harvestLog` records `bushels: unit === 'bu' ? quantity : 0` (:1248-1251). The whole-field path deliberately converts lb to bushel-equivalents for insurance at `src/farmbench/engine/crop-completion-harvest.ts` (:1674-1682, comment: "otherwise mint a full shortfall indemnity").
- **Caller chain:** zoned `harvest_field` -> `crop-zone-commit` `harvestZone` -> `harvestLog` -> `indemnityCentsFromPolicy` -> `insuranceSettlementNight`.
- **Effect:** every field opens with zones (`scenario.ts#buildOpeningStripZonesForField`), so a harvested sunflower zone records acres with zero bushels and is paid the full guarantee despite a good harvest.
- **Fix:** apply the same `oilseedLbPerBu` conversion in the zoned path (or record the lot's native unit and convert centrally in `indemnityCentsFromPolicy`).

## Low

### F70-12 - `get_insurance_status` misreports APH provenance
- **Evidence:** `src/farmbench/tools/registry/observe.ts#observeToolEntries` hardcodes `aphSource: calibrated === undefined ? 'policy_term' : 'rma_profile'` (:1284-1285) and `aphHistory: []` (:1286), while `enroll_insurance` stores `aphHistoryYears` (`insurance.ts:399-401`) after a history-derived APH.
- **Caller chain:** `enroll_insurance` -> policy `aphHistoryYears` -> `get_insurance_status`.
- **Fix:** publish `aphHistoryYears` and derive `aphSource` from it; drop the "no multi-year production history is modeled" note (:1272).

### F70-13 - No pre-purchase RMA quote exists
- **Evidence:** `src/farmbench/tools/registry/observe.ts#observeToolEntries` publishes only the ladder keys from `RMA_CROP_PROFILES.corn` (:1269-1272); `rmaProducerPremiumCentsPerAcre` and `rmaHarvestPriceCentsPerBu` have no read-side caller outside enrollment (`calibrated-finance.ts:224-249`; only `insurance.ts:386` and `insurance-engine.ts:333` consume them).
- **Caller chain:** none - grep over `src/farmbench` finds no read-side consumer; the pricing helpers are reachable only inside `enroll_insurance`.
- **Fix:** add a read-only quote action or extend `coverageBasis` with per-crop premium, projected/harvest price, APH and guarantee per acre.

### F70-14 - Dead RMA constants, dead insurance helpers, and inert policy fields
- **Evidence:** `src/farmbench/engine/calibrated-finance.ts#RMA_DEADLINES` `latePlantingMaxDays`, `latePlantingLossPctPerDay` and `adjusterHoldDays` (:218-220) have no reader (grep over `src/farmbench`); the hold is a second constant, `insurance-engine.ts#CROP_ADJUSTER_HOLD_DAYS` (:1006). `src/farmbench/engine/insurance.ts#latePlantingGuaranteeFactor` (:44-47) and `#insurancePremium` (:22-41) have no internal caller, only public-barrel exports. `InsurancePolicy.unitStructure` and `.fields` are written (`insurance-engine.ts:316-317`) and never read.
- **Caller chain:** none for these symbols (grep over `src/farmbench` finds only the definitions and public-barrel exports).
- **Fix:** wire late-planting reduction into the prevented-planting guarantee or delete it; keep one adjuster-hold constant; price or drop `unitStructure`/`fields`.

### F70-15 - The prevented-planting notice requirement declares a forfeiture nothing enforces
- **Evidence:** `src/farmbench/engine/compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS` `prevented_planting_notice` (:73-80) declares `missedOutcome: 'programme_payment_forfeited'`; no code reads the filing, and `settleDuePreventedPlanting` (`insurance-engine.ts:654-800`) pays regardless.
- **Caller chain:** none - grep over `src/farmbench` finds no consumer of the filing; the requirement is declared only in `COMPLIANCE_FILING_REQUIREMENTS`.
- **Fix:** gate the PP settlement on the filed notice, or remove the declared outcome.

### F70-16 - The harvest price is a constant, never the season's realized price
- **Evidence:** `src/farmbench/engine/calibrated-finance.ts#rmaHarvestPriceCentsPerBu` (:247-249) is persisted once at enrollment (`insurance-engine.ts:333`) and read at settlement (`:393-397`); no settlement code reads `state.market` closes.
- **Caller chain:** `enroll_insurance` -> policy `harvestPriceCentsPerBu` -> `indemnityCentsFromPolicy` -> `insuranceSettlementNight`.
- **Fix:** use the recorded season harvest price bounded to the RMA band, or disclose the constant as the settlement authority.

### F70-17 - The APH-from-history stage is unreachable in a 365-day run
- **Evidence:** `src/farmbench/engine/insurance-engine.ts#aphYieldFromHistory` (:430-468) has one caller, `enroll_insurance`, gated on `historyYields.length >= 4` (`insurance.ts:366-370`); `#harvestYieldsBefore` returns nothing in a fresh one-year attempt (:476-498).
- **Caller chain:** `harvestLog` (prior years) -> `harvestYieldsBefore` -> `enroll_insurance`; empty in year 0.
- **Fix:** disclose that a one-year attempt always uses the catalog APH, or seed an opening APH basis so the stage is exercised.

## Passing checks (no finding)

- The calibrated profile is live, not dead: `RMA_CROP_PROFILES` -> `enroll_insurance`/`claim_prevented_planting` -> `createInsurancePolicy` -> `insuranceSettlementNight`; also read by `get_insurance_status` and `timing-curves.ts#FINAL_PLANTING_DAYS`.
- The harvest price reaches settlement (`insurance-engine.ts:333`, `:393-397`), not only a notice.
- `rmaClaimTimeliness` is the single timeliness decision (`reportCropLossNotice` :1096), not a caller boolean.
- One claim per policy-year and one settlement per policy-year (`insurance.ts:484-495`; `insurance-night.ts:194-200`, :418-422), backed by `invariants-insurance.ts:109-120`.
- Prevented-planting dedupe pools (claim/acres/cumulative/policy) hold, and duplicates are dropped with a notice (`insurance-engine.ts:574-622`, :672-698).
- Caller-supplied APH/price/subsidy cannot set the enrolled policy (`insurance.ts:294-393`).
- The Day-365 Night settlement is reachable at the 365-day horizon (`dispatcher.ts:1400-1425`; `finance-system.ts:164`).
