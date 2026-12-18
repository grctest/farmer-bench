# Stage 1 - Policy integrity: encode, decode, and what status exposes

Lens question: *does the policy round-trip through encode and decode, and does status expose sum insured, coverage share and notice day?*

## What the docs say

- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`: non-crop policies are "encoded and checked by `encodeNonCropPolicy`, `decodeNonCropPolicy`, and `claimNoticeMet`, with `COINSURANCE_REQUIRED_PCT` setting the coverage share."
- `lat.md/information-programs.md#Insurance`: `get_insurance_status` "reports crop policies, totals, decoded non-crop policies, active status, and claim counts"; non-crop cover is "punitive when underinsured".
- `lat.md/tool-catalog.md#Money and risk`: the insurance group "creates and manages crop and asset insurance".
- `lat.md/finance-night.md#Insurance and payroll`: premiums bill nightly and settle at year end.

## The live code path

- Encode/decode: `src/farmbench/engine/non-crop-insurance.ts#encodeNonCropPolicy` (411-449), `#decodeNonCropPolicy` (452-492), `#findNonCropPolicy` (495-504).
- Enrollment: `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` -> `enroll_non_crop_policy` (1263-1397). It requires a real machine/equipment/structure (`non-crop-insurance.ts#hasInsuredAsset` 565-567), refuses a duplicate id, validates sum insured, deductible and renewal day, ignores the caller rate, and derives it from the asset class (`#nonCropRateForAsset` 553-558).
- Status: `src/farmbench/tools/registry/observe.ts#observeToolEntries` -> `get_insurance_status` (1192+). The non-crop rows are built at 1211-1260 by decoding every `noncrop_policy:` application and adding `active`, `claims`, `basePremiumCents` and `renewalPremiumCents`.
- Persisted policy seam: `programsState.applications` (`non-crop-insurance.ts#NON_CROP_POLICY_PREFIX`, 350) plus a write-only count seam `extendedSystems.nonCropInsurance.policies` (`state/types.ts` 255, written at `insurance.ts` 1387-1390, validated at `state/invariants-extra.ts` 2711-2715).

## What works

- **Round-trip.** Probed: `encodeNonCropPolicy({policyId:'M-001', sumInsuredCents:123456, rate:0.02, renewalDay:200, deductibleCents:5000, carriedCents:100000, requiredCents:98765})` -> `noncrop_policy:M-001:123456:0.02:200:5000:100000:98765` and `decodeNonCropPolicy` returns an equal object. The id is URI-encoded, so a `:` in an id cannot shift fields.
- **Encode validates its inputs**: non-empty id, whole non-negative cents, finite non-negative rate, renewal day in 1..365.
- **One policy per asset id**: `findNonCropPolicy` refuses a second enrollment with `ALREADY_FILED`.
- **Caller rate is ignored**, not trusted: `ignoredArgs: ['rate']` and the engine rate is persisted.
- **Status decodes the persisted policies** and reports sum insured, rate, renewal day, deductible, carried/required, active state, claim count and current renewal premium.
- **Structures (including the opening grain bin) are insurable**: probed at seed 1, every opening structure (`barn`, `machine_shed`, `grain_bin_hopper`, `fuel_tank`, `water_system`, `perimeter_fence`) resolves to asset class `structure` at rate `0.015`.

## What is broken or missing

**M - status never exposes the notice window or the real coverage share.**
`get_insurance_status` (`observe.ts` 1211-1260) publishes the decoded record and premium only. There is no notice day, notice deadline, loss-day, claim window or `claimNoticeMet` field, and no replacement value. The helper written for exactly that summary, `non-crop-insurance.ts#nonCropPolicyStatus` (874-912), has **no live caller**: its only references are the public barrels (`src/farmbench/public/engine.ts`, `public/engine-production.ts`) and `api-manifest.json`. It also throws on a zero replacement value because it calls `coinsurancePenaltyFactor` unconditionally (probed: `RangeError: replacement value must be finite and positive`).

**M - the persisted `requiredCents` cannot reveal under-insurance.**
`enroll_non_crop_policy` stores `requiredCents = round(sumInsuredCents * 0.8)` (`insurance.ts` 1361). A policy is therefore always exactly "adequately covered" against its own stored requirement, while the claim path recomputes the requirement from the real asset value (`non-crop-insurance.ts#nonCropRequiredCents` 607-623). Status shows the self-referential number, not the one the claim will use.

**L - decode is not the mirror of encode.**
`decodeNonCropPolicy` only checks field count, non-empty id, finiteness and safe-integer-ness (452-492). Probed: `noncrop_policy:M-001:-5:-1:0:0:0:0` decodes to `{sumInsuredCents:-5, rate:-1, renewalDay:0, ...}`, and feeding that to `nonCropPremiumCents` throws `RangeError: sum insured must be finite and non-negative`. Nothing in `state/invariants.ts` validates encoded non-crop policies: `state/invariants-insurance.ts#assertInsuranceState` walks only `state.insurance.policies` (crop) and has no `noncrop` reference at all.

**L - the policy can outlive its asset silently.**
No sale path cancels a non-crop policy: `sell_machine` (`tools/registry/machinery.ts`) and `sell_structure` (`tools/registry/structures.ts`) never read `programsState.applications`. Stage 4 shows this is economically exploitable, not just cosmetic.

**L - the count seam is a second, write-only authority.**
`extendedSystems.nonCropInsurance.policies` is written from a filter over applications (`insurance.ts` 1377-1379) and read by nobody; status recounts the applications itself (`observe.ts` 1211). The invariant only requires a non-negative count, so it can drift from the policy list without a failure.

**L - `assetCovered` is dead.**
`non-crop-insurance.ts#assetCovered` (329-347) models "a newly purchased structure is uncovered until reported", but it has no caller outside the public barrels. Nothing checks a purchase-report day at claim time.

## Fixes

- Call `nonCropPolicyStatus` from `get_insurance_status` (or inline the same fields) and pass the real `nonCropAssetValueCents`; add `noticeDays: CLAIM_NOTICE_DAYS`, `noticeDeadlineDay`, `replacementValueCents`, `penaltyFactor` and `assetPresent` to each non-crop row. Guard `replacementValueCents <= 0` before `coinsurancePenaltyFactor`.
- Stop persisting a self-referential `requiredCents`, or publish both `requiredPersistedCents` and `requiredFromAssetCents` with their basis labels.
- Make `decodeNonCropPolicy` reject the same ranges `encodeNonCropPolicy` enforces (rate >= 0, cents >= 0, renewal 1..365), and add an `assertNonCropPolicies` check to the invariant hub.
- On every asset sale, cancel or flag its non-crop policy (or refuse the sale until the policy is cancelled), and require `hasInsuredAsset` at claim time.
- Delete the count seam or reconcile it in an invariant; remove `assetCovered` or wire it.
