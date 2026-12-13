# Stage 1 - Policy authority

Enrolment requires a real insured asset and derives the rate from the asset
class; the agent chooses sum insured, deductible, carried value and renewal day
within validated bounds. The premium is billed at Night.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `enroll_non_crop_policy` (`policyId`, `sumInsuredCents`, `deductibleCents`, `renewalDay`, optional `carriedCents`, `rate`) | `insuranceToolEntries` order 32.1, domain `insurance`, phase `M/A/E` | Enroll handler | Encodes a `NonCropPolicyRecord` into `programsState.applications` | `settleDueNonCropPremiums` in the lending Night pass | One record per policy id; `ALREADY_FILED` on repeat | Status tool publishes policy detail | No cash at enrolment; premium at renewal | `src/farmbench/tools/registry/insurance.ts:1270-1400`; `src/farmbench/engine/finance/lending-night.ts:117` | source-verified |
| Real asset | Same | Same | Same | `hasInsuredAsset` rejects ids that are not a machine/equipment/structure (`UNKNOWN_ID`) | - | `nonCropAssetClass` derives the class | - | - | `src/farmbench/engine/non-crop-insurance.ts#hasInsuredAsset` | source-verified |
| Rate authority | Same | Same | Same | `rate = nonCropRateForAsset(state, policyId)`; a caller `rate` is echoed in `ignoredArgs` | - | Base rates by class | - | - | `src/farmbench/engine/non-crop-insurance.ts#nonCropRateForAsset`, `#NON_CROP_BASE_RATE_PCT` | source-verified |
| Caller terms | Same | Same | Same | Sum insured must be a positive safe integer; deductible `0 <= d < sumInsured`; renewal day today..365; carried clamped to sum insured | - | `requiredCents` stored as `sumInsured x 80%` but peril-backed claims recompute from asset value | - | - | `src/farmbench/tools/registry/insurance.ts:1303-1366`; `src/farmbench/engine/non-crop-insurance.ts#nonCropRequiredCents` | source-verified |
| Premium authority | Night | - | `settleDueNonCropPremiums` | `renewalPremiumCents(nonCropPremiumCents(sumInsured, rate), claimCount)` - 15% uplift per claim capped at 60% | Night on `renewalDay` | `noncrop_premium_paid:<id>:<year>` marker; one charge per year | `NON_CROP_PREMIUM_DUE` notice | `insurance` debit / `cash` credit | `src/farmbench/engine/non-crop-insurance.ts#settleDueNonCropPremiums` | source-verified |

## Walk decision

- Coverage, premium and deductible come from catalog and state, never a caller
  rate: **present for the rate**; sum insured/carried/deductible remain agent
  choices (a policy decision, validated and bounded).
- Fully functional: **partially** - see INS-04 for the re-enrol premium gap.
