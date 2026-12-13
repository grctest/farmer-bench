# Stage 2 - Coverage

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tools: `enroll_insurance`, `enroll_non_crop_policy`, `renew_non_crop_policy`,
`file_acreage_report`, `get_non_crop_insurance`.

## Evidence matrix

| Gate | Result | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| Exposed | Pass | all five entries registered once in `insurance.ts` / `finance.ts` | `tools/registry/insurance.ts:181,1113,1270,1405`; `finance.ts:1810` | source-verified |
| Reachable | Pass | crop enrollment requires a supported crop, coverage in {65,75,80,85} and day <= sales closing (74); refusals are specific | `insurance.ts:290-330`; `calibrated-finance.ts:216-225` | source-verified |
| Effective | Pass | APH is state-derived from harvest history (>= 4 years) or the crop profile; caller `aph`, `projectedPriceCents`, `premiumRate`, `subsidyPct` are echoed as ignored | `insurance.ts:330-380`; `insurance-engine.ts#aphYieldFromHistory` (436-482) | source-verified |
| Effective | Pass | premium is the published per-acre RMA table x acres; subsidy comes from the published rate table row | `insurance-engine.ts#rmaInsurancePremiumCents` (352-361) | source-verified |
| Effective | Pass | policy calendar is persisted on the policy; deadline reads never borrow a catalog date | `insurance-engine.ts#policyDeadlineDay` (277-285) | source-verified |
| Effective | Pass | acreage report is a real filing with a day-137 deadline, current-year-only, idempotent, writing the compliance marker | `finance.ts:1810-1985`; `compliance-system.ts:53-60` | source-verified |
| Executed | Pass | cancel refuses a current-year claim or prevented-planting claim; renew is only before sales closing and coverage starts on the renewal day | `insurance.ts:208-290` | source-verified |
| Executed | Pass | non-crop policies encode into `programsState.applications`, decode back, carry renewal day, rate, sum insured; lapse and re-enrollment markers keep a lapsed policy lapsed across the year reset | `non-crop-insurance.ts:415-520,166-237`; `insurance.ts:1270-1450` | source-verified |
| Effective | Pass | non-crop payout is capped by sum insured and carried value, coinsurance and deductible applied; settled-claim once key prevents a second indemnity | `non-crop-insurance.ts:90-151` | source-verified |
| Observable | Pass | status tools expose policy records, renewal day, deadline and premium | `observe.ts:1188`; `insurance.ts:1113` | source-verified |
| Recoverable | Pass | unknown policy, deadline passed and already-active refusals are specific and non-destructive | `insurance.ts:208-330` | source-verified |
| Effective | **Fail** | the coverage-voiding sales-closing filing is due day 15 while enrollment is legal to day 74; enrollment does not record the filing and a late filing still voids (INS-01) | `compliance-system.ts:65-73`; `calibrated-finance.ts:216-225`; `insurance-engine.ts:1188-1226`; `finance/insurance-night.ts:277-309` | source-verified |

## Trace

Enrollment is honest about inputs and catalogs, and the premium is billed at Night on the persisted premium due day. The defect is calendar authority: three deadlines disagree for the same duty. `insurance_sales_closing` (compliance, day 15) is the one that voids coverage (`COVERAGE_VOIDING_FILING_IDS`), while `enroll_insurance` only checks the RMA sales-closing day (74). `file_report report_type=insurance_sales_closing` is the only writer of that filing marker; the enrollment tool does not call it.
