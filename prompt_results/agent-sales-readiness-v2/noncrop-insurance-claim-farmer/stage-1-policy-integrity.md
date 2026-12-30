# Stage 1 — Policy integrity

## Question

Does the policy round-trip through encode and decode, and does status expose sum
insured, coverage share and notice day?

## Evidence

- `source-verified` — `src/farmbench/engine/non-crop-insurance.ts`
  - `encodeNonCropPolicy` (line 466) serialises
    `noncrop_policy:<id>:<sum>:<rate>:<renewal>:<deductible>:<carried>:<required>`
    (8 colon parts).
  - `decodeNonCropPolicy` (line 507) requires exactly 8 parts, rejects a
    non-finite field and non-integer cents, and returns the same shape used by
    `enroll_non_crop_policy`.
  - `listNonCropPolicies` / `findNonCropPolicy` read the `programsState.applications`
    seam; `encodeNonCropPolicy` validates positive/whole-cent fields and a
    `renewalDay` in 1..365.
- `source-verified` — `get_insurance_status` (`src/farmbench/tools/registry/observe.ts:1264`)
  decodes every `noncrop_policy:` entry and returns the raw record plus
  `active`, `claims`, `basePremiumCents`, `renewalPremiumCents`.
- `source-verified` — `get_non_crop_insurance` (`src/farmbench/tools/registry/insurance.ts:1331`)
  returns `requiredCents`, `carriedCents`, `coinsurancePct`, `deductibleCents`,
  `renewalDay`, `policyActive`, and `lossDay` when a loss is supplied.
- `source-verified` — the tool-facing `nonCropPolicyStatus` helper
  (`src/farmbench/engine/non-crop-insurance.ts:951`) computes `coinsurancePct`
  and `penaltyFactor`, but no tool calls it; it is only exported and tested.

## What works

- The policy record survives encode → decode in both directions; the apps-string
  seam is a real, deterministic serialisation, not a stub.
- `enroll_non_crop_policy` refuses an unknown asset id (`UNKNOWN_ID`), refuses
  over-insurance above `nonCropAssetValueCents`, and rejects a deductible at or
  above the sum insured.
- `sumInsuredCents`, `carriedCents`, `requiredCents` and `renewalDay` are all
  visible to the agent through `get_insurance_status`.

## What is broken or missing

1. **Notice window and claim deadline are not exposed by status.** Neither
   `get_insurance_status` nor `get_non_crop_insurance` returns
   `CLAIM_NOTICE_DAYS` (30) or a `claimDeadlineDay`. The claim denial path does
   return `noticeDays`, so the number only appears after a late claim. An agent
   planning a claim cannot read the 30-day rule from state.
2. **No computed coverage share in status.** `get_insurance_status` publishes the
   raw `carriedCents` and `requiredCents` but not `coinsurancePct` or
   `penaltyFactor`; `get_non_crop_insurance` exposes `coinsurancePct` only when a
   loss is supplied. `nonCropPolicyStatus` already computes both fields and is
   simply not wired into `observe.ts`.
3. **Persisted `requiredCents` is not the authority the claim path uses.**
   `enroll_non_crop_policy` (line ~1615) stores
   `requiredCents = sumInsured × 0.8`, while `nonCropRequiredCents` (line 678)
   recomputes `assetValue × 0.8` for peril-backed claims. Status therefore shows
   a `requiredCents` that can disagree with what a real claim will apply.
4. **`renewalDay` is stored but never displayed as a claim-window deadline.**
   `settleDueNonCropPremiums` only bills on `renewalDay`; the agent cannot see
   the date on which the policy will lapse from `get_insurance_status` other
   than the raw `renewalDay` field.

## Fixes

- In `observe.ts` `get_insurance_status`, map each non-crop policy through
  `nonCropPolicyStatus({...})` (or at minimum add `penaltyFactor`,
  `coinsurancePct`, `noticeDays: CLAIM_NOTICE_DAYS`) so coverage share and the
  notice window are readable before a claim.
- Make `enroll_non_crop_policy` persist `requiredCents` from
  `nonCropRequiredCents` (asset value × 0.8) rather than
  `sumInsured × COINSURANCE_REQUIRED_PCT`, or drop the stored field so one
  authority (`nonCropRequiredCents`) remains.

