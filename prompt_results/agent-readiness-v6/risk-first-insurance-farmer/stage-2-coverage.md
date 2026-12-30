# Stage 2 — Coverage

## Scope

`enroll_insurance`, `enroll_non_crop_policy`, `renew_non_crop_policy`, and `file_acreage_report`; verify crop profile/APH derivation, sales-closing and acreage deadlines, asset-backed non-crop policies, premiums/subsidies, and lapse/re-enrollment behavior.

## Run frame

Seed `1` (target), ruleset `standard`, opening scenario `createRun` (year 0, day 1, morning), horizon 365 days. Source-only; no dispatcher probe.

## Verdict

**Partially functional.** Registration, state-derived APH/premium, acre caps, one-policy-per-crop-year, non-crop asset binding, coinsurance and lapse handling are all source-verified. Two defects touch the persona's coverage economics: the payable wall understates the crop premium (F-RF-02) and the prevented-planting settlement recomputation is disabled for hyphenated policy ids (F-RF-05).

## Evidence matrix

| Gate | Public tool (schema) | Registration / availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `enroll_insurance` (generated mutation schema; `action=cancel` or `renew`, `crop`, `coverageLevel`, `insuredAcres`, `fields`, `policyId`, `unitStructure`) | `insurance`, order 23, phase `M/A/E`; no prerequisite gate | `insuranceToolEntries` | builds `InsurancePolicy` via `createInsurancePolicy`; `aph` from `harvestYieldsBefore`/`aphYieldFromHistory` (needs ≥4 history years, else `RMA_CROP_PROFILES`), premium `rmaInsurancePremiumCents`, deadlines `RMA_INSURANCE_DEADLINES`; stamps `filed:insurance_sales_closing:<day>` | `insuranceBillingNight` bills producer premium on `premiumDueDay`; `insuranceSettlementNight` settles day 365 | `insurance.policies[]`; one-active-per-crop-year gate; `ALREADY_FILED` on duplicate id; cancelled/covered-year guards | `INSURANCE_PREMIUM_DUE` notice; named deadlines in observation; `get_insurance_status` | no ledger at enrollment; premium ledger debit `insurance`/credit `cash` at Night | `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`, `src/farmbench/engine/insurance-engine.ts#createInsurancePolicy`, `rmaInsurancePremiumCents` | source-verified |
| Reachable | `enroll_insurance` deadline gate | `state.clock.day > RMA_INSURANCE_DEADLINES.salesClosingDay` → `DEADLINE_PASSED` | same | run day 15 (`runDayFromJanDayOfYear(74)`) | — | `RMA_INSURANCE_DEADLINES` derived from `RMA_DEADLINES` via `rmaDeadlineRunDay` | named deadline `insurance:rma:sales_closing` | — | `src/farmbench/engine/insurance-engine.ts#RMA_INSURANCE_DEADLINES` | source-verified |
| Reachable | `file_acreage_report` (generated schema; `crop`, `filedAcres`/`acres`, `year`/`yearIndex` rejected off-current-year) | `finance`, order 36.11, phase `M/A/E` | `financeToolEntries` | `acreageReportKey` + `fsa_acreage_day:` marker + `complianceFiledKey('acreage_report', …)`; caps at `farmAcreageForAid` | `sweepComplianceFilings` and `postFsaArcPlc` read the report; `claim_prevented_planting`/`report_crop_loss` require it | `programsState.applications`; `INVALID_ACRES` over farm; `DEADLINE_PASSED` after day 137; re-file keeps earliest filing day | `get_programs` readout; deadline rows | none | `src/farmbench/tools/registry/finance.ts#financeToolEntries`, `acreageReportDayFor` | source-verified |
| Exposed | `enroll_non_crop_policy` (generated schema; `policyId`, `sumInsuredCents`, `deductibleCents`, `renewalDay`, `carriedCents`, `rate` echoed) | `insurance`, order 32.1, phase `M/A/E` | `insuranceToolEntries` | `hasInsuredAsset` requires real machine/equipment/structure id; `nonCropRateForAsset` by class; `encodeNonCropPolicy` into applications; `sumInsured ≤ nonCropAssetValueCents`; `requiredCents = 80%` | `settleDueNonCropPremiums` bills on renewal day, writes `noncrop_lapsed:` on lapse | `programsState.applications`, `funds['noncrop_claims_*']`, `extendedSystems.nonCropInsurance.policies` count | `NON_CROP_LAPSED` / `NON_CROP_PREMIUM_DUE` notices; `get_insurance_status` decoded policies | premium posted `insurance`/`cash` at renewal | `src/farmbench/engine/non-crop-insurance.ts#encodeNonCropPolicy`, `settleDueNonCropPremiums` | source-verified |
| Exposed | `renew_non_crop_policy` (generated schema; `policyId`) | `insurance`, order 32.2, phase `M/A/E` | `insuranceToolEntries` | appends `noncrop_reenroll:<id>:<year>:<day>` | `policyActive` reads the re-enrol marker | `programsState.applications` | — | none at renewal (premium on next renewal day) | `src/farmbench/engine/non-crop-insurance.ts#nonCropReEnrolledDay`, `policyActive` | source-verified |
| Effective | `enroll_insurance` cancel/renew | `action=cancel` blocked when a current-year claim exists; `action=renew` only through `salesClosingDay`, sets `coverageStartDay = today` | `insuranceToolEntries` | `cropPolicyCoversDay` excludes cancelled/lapsed/earlier-day coverage | `cropClaimReadiness`, `insuranceSettlementNight`, `coverageVoidForFilings` | `status`, `coverageYearIndex`, `coverageStartDay`, `premiumBilledYearIndex` | `get_insurance_status` shows cancelled/lapsed | no refund on cancel | `src/farmbench/engine/insurance-engine.ts#cropClaimReadiness`, `cropPolicyCoversDay` | source-verified |

## Trace notes

- **APH / price / premium derivation is state-derived.** `harvestYieldsBefore(state, crop, yearIndex)` returns prior harvest years; with ≥4 the policy stores `aphHistoryYears`; otherwise `RMA_CROP_PROFILES[crop].aphBuPerAcre`. `projectedPriceCents` and `harvestPriceCentsPerBu` come from the calibrated profile. `premiumCents = rmaInsurancePremiumCents(crop, coverage, acres)` is the **producer-paid** premium per acre × acres (test-pinned: 80% corn = 1,285 c/acre); `subsidyPct` comes from `INSURANCE_RATES` (0.48 at 80%).
- **Caller cannot mint acres or economics.** `insuredAcresAuthority` bounds by persisted fields (or `farmAcreageForAid`); unknown field ids → `VALIDATION_ERROR`; over-farm acres → `INVALID_ACRES`. Caller `aph`, `projectedPriceCents`, `premiumRate`, `subsidyPct` are echoed in `ignoredArgs`.
- **One policy per crop-year.** A second active same-crop same-year policy returns `ALREADY_FILED` with the existing policy id and a cancel hint; `insuranceSettlementNight` separately de-duplicates by crop year for legacy duplicates.
- **Sales-closing marker.** Enrollment stamps `filed:insurance_sales_closing:<day>` so `coverageVoidForFilings` cannot void coverage for a requirement the agent was never told to file.
- **Non-crop policy binding and payout guard.** Policy ids must match a real machine/equipment/structure (`hasInsuredAsset`); `sumInsuredCents` capped at the asset's engine replacement value; coinsurance `requiredCents` is 80% of the real asset value (or the persisted requirement for asset-less fallbacks); `claimPayoutCents` applies notice, active status, coinsurance and an annual aggregate cap (`nonCropAnnualCapCents`).
- **Account for defects.** `upcomingObligationItems` reports the crop premium at `premiumCents × (1 − subsidyPct)`, while `insuranceBillingNight` posts `premiumCents`; `settleDuePreventedPlanting` recomputes the policy guarantee from `dedupeKey.split('-')[0]`, which truncates hyphenated default ids (`POL-1`).

## Findings touched

- F-RF-02 (High): payable wall double-subsidises the crop premium.
- F-RF-05 (Medium): prevented-planting settlement recompute disabled for hyphenated policy ids.
- F-RF-06 (Medium): FSA acreage/payment window basis (`file_acreage_report`'s election window is affected through `fsaElectionDeadlineFor`).

## Not verified at runtime

- Enrollment and billing were not executed against a fixed-seed dispatcher; exact cash movements are source-derived only.

