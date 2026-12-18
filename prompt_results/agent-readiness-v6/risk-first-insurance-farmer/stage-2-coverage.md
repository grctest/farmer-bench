# Stage 2 - Coverage

Buy the policies and file the acreage report: `enroll_insurance`, `enroll_non_crop_policy`,
`renew_non_crop_policy`, `file_acreage_report`, plus the Night premium billing that makes
coverage real.

Header: seed `--seed 1` (probe convention), ruleset `realism_v1`, opening `standard`,
horizon 365 days / 1,460 ticks. Probe status: **not re-probed** (source-only audit).

## Trace

| Public tool/action | Registration and availability | Handler and engine mutation | Night/scheduler caller | Persisted state and invariant | Observation/alert | Ledger/NAV |
|---|---|---|---|---|---|---|
| `enroll_insurance` (`enroll`) | `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` order 23, domain `insurance`, phase `M/A/E`. No `available` predicate. Provider schema requires `crop` (`src/farmbench/tools/registry.ts` required alternatives). | `insurance.ts:183-409`. Derives APH (`harvestYieldsBefore` ≥ 4 years → `aphYieldFromHistory`, else the RMA profile), projected price, subsidy from `INSURANCE_RATES`, premium from `rmaInsurancePremiumCents`; creates the policy via `insurance-engine.ts#createInsurancePolicy`; appends to `state.insurance.policies`. | Premium billed by `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight` on `premiumDueDay` (227). | `state.insurance.policies` validated by `invariants-insurance.ts#assertInsuranceState` (unique ids only; no count or acreage cap). | Sales-closing deadline (day 74) is in the deadline wall; policy holds and totals via `get_insurance_status`. | No posting at enrollment; premium posted at Night (stage 6). |
| `enroll_insurance` (`cancel`) | same entry | Refuses an already-cancelled policy, a current-year claim (`claimYearIndex`) or a current-year prevented-planting claim key. Sets `status: 'cancelled'`, non-refundable. | `insuranceBillingNight` still bills the enrolled year's premium because cancellation does not change `premiumBilledYearIndex`/coverage year. | `status` is part of the invariant's closed enum. | Renewal path remains open until sales-closing day. | No refund. |
| `enroll_insurance` (`renew`) | same entry | Refuses past the policy's own `salesClosingDay` (`DEADLINE_PASSED`) and a policy already active this year. Sets `coverageYearIndex` and `coverageStartDay = today`. | Billing on the next premium due day. | Coverage day gates later loss reports and prevented-planting events (`cropPolicyCoversDay`). | `get_insurance_status` shows the policy. | No posting. |
| `enroll_non_crop_policy` | `insurance.ts#insuranceToolEntries` order 32.1, phase `M/A/E`. | `insurance.ts:1272-1395`. Requires `hasInsuredAsset` (real machine/equipment/structure) else `UNKNOWN_ID`; refuses a duplicate policy; requires positive safe-integer `sumInsuredCents`, `0 <= deductible < sum insured`, `renewalDay` in today..365; rate from `nonCropRateForAsset`; `carriedCents` defaults to sum insured; `requiredCents = 0.8 × sum insured`; encodes through `non-crop-insurance.ts#encodeNonCropPolicy` into `programsState.applications`. | `settleDueNonCropPremiums` (`non-crop-insurance.ts:762-859`) runs in `lending-night.ts#settlementSweepsNight` on the renewal day. | Encoded string marker in `programsState.applications`; `decodeNonCropPolicy` returns null on malformed entries. `extendedSystems.nonCropInsurance.policies` is a count only. | `get_insurance_status` decodes the policy with active status, claims and renewal premium. | Premium posted at Night (stage 6). |
| `renew_non_crop_policy` | `insurance.ts#insuranceToolEntries` order 32.2, phase `M/A/E`. | `insurance.ts:1407-1436`. Appends `noncrop_reenroll:<policy>:<year>:<day>`. No cash, no check that the policy is lapsed. | `policyActive` reads the marker in premium billing and claim paths. | A second call on the same day produces a duplicate application string, which `assertProgramsState` rejects at dispatch. No bound on entries across days. | `get_insurance_status` shows active again. | No posting. |
| `file_acreage_report` | `src/farmbench/tools/registry/finance.ts#financeToolEntries` order 36.11, domain `finance`, phase `M/A/E`. | `finance.ts:1937-2077`. `crop` via `fsaCropKey`; caller `filedAcres` must be positive but has **no upper bound** against farm acreage; only the current crop year; day > 137 → `DEADLINE_PASSED`; idempotent for the same year/acreage; keeps the earliest filed day; records `acreage_report:year:crop:acres:filedDay`, `fsa_acreage_day:...` and `filed:acreage_report:...`. | Read by `claimDocumentsFiledForCrop`, `filedAcreageFor`, `fsaPaymentReadout` and prevented-planting. | Applications unique (`assertProgramsState`); the report's acreage is not checked against `state.fields`. | `get_programs`/`get_fsa_payment` publish the filed acreage. | No posting. |

## Coverage derivation (source-verified)

- Crop APH: `aphYieldFromHistory` averages the most recent 4-10 years with replacement backfill
  (`insurance-engine.ts:430-468`); a first-year run has no history and uses
  `RMA_CROP_PROFILES[crop].aphBuPerAcre` (corn 205). This is state-derived for APH.
- Price and premium: `projectedPriceCentsPerBu` and `producerPremiumCentsPerAcre` come from
  `RMA_CROP_PROFILES` (`calibrated-finance.ts:134-206`); the caller's `aph`,
  `projectedPriceCents`, `premiumRate` and `subsidyPct` are echoed in `ignoredArgs`
  (`insurance.ts:340-345`).
- Subsidy: `INSURANCE_RATES` supplies the coverage-level subsidy (`insurance.ts:316-319`);
  Night bills `insuranceSubsidyCents(premiumCents, subsidyPct)` (`insurance-night.ts:82-86`).
  Because `premiumCents` is already the RMA *producer* premium, the subsidy is applied to
  an already-subsidised amount (F16-13).
- Deadlines: every policy stores its own sales-closing, acreage, premium and Dec 10 dates
  (`createInsurancePolicy`, `policyDeadlineDay`); a legacy policy with no Dec 10 field reports
  null instead of borrowing the catalog date.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Crop APH, price, premium and deadlines are state/catalog-derived; caller overrides are ignored and echoed | `insurance.ts:320-408`; `insurance-engine.ts:277-337`; `tests/unit/tools/tier0-economic-exploits.test.ts:339-364` | source-verified |
| `insuredAcres` is validated only as finite and non-negative | `insurance.ts:320-327`; no maximum in `input-schema-fallbacks.ts` for `insuredAcres` | source-verified |
| Any number of crop policies may coexist for one crop | `insurance.ts:346-359` checks only `policyId`; `invariants-insurance.ts:7-121` has no count cap | source-verified |
| Filed acreage is caller-chosen with no farm-acreage cross-check | `finance.ts:1943-1965` | source-verified |
| Non-crop policy must name a real machine/equipment/structure | `insurance.ts:1275-1286`; `non-crop-insurance.ts#hasInsuredAsset` | source-verified |
| Renewal marker restores claim eligibility after a lapse | `non-crop-insurance.ts#policyActive`; `insurance.ts:1407-1436` | source-verified |
| A policy enrolled after day 15 can still indemnify | contradicted by F16-07 (`coverageVoidForFilings`) | source-verified contradiction |

## Findings

- **F16-03** (Critical): caller-controlled `insuredAcres`/filed acreage with no farm cap.
- **F16-04** (Critical): unlimited same-crop policies, each settling independently.
- **F16-07** (High): day-15 compliance filing voids coverage for day-16..74 enrollments.
- **F16-13** (Low): producer premium is subsidised twice at billing.
- **F16-16** (Low): status readout contradicts the APH derivation.

## Stage verdict

**Partially functional.** The coverage actions are exposed, reachable, executed and
effective at the state level, and the non-crop asset binding is real. But the crop policy is
not bounded to the farm, is not unique per crop, and its ability to pay depends on a
separate filing deadline that the enrollment tool never mentions.
