# Stages 1-2: policy authority and inspection

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime not re-probed. Evidence: source-verified.

## Stage 1 - Policy authority

- Tool: `enroll_non_crop_policy` (`src/farmbench/tools/registry/insurance.ts:1245`).
  `policy_id` must name a real machine, equipment item or structure
  (`hasInsuredAsset`, `src/farmbench/engine/non-crop-insurance.ts:569`), otherwise
  `UNKNOWN_ID`; a second enrolment returns `ALREADY_FILED`.
- Rate comes from the asset class, never the caller:
  `nonCropRateForAsset` / `NON_CROP_BASE_RATE_PCT` (equipment 2%, structure 1.5%,
  other 5%) (`non-crop-insurance.ts:534-562`). Caller `rate`, `sumInsuredCents`,
  `carriedCents`, `requiredCents`, `deductibleCents` and `renewalDay` are echoed in
  `ignoredArgs` on the claim reads (`insurance.ts:1226-1239`).
- Coverage requirement is the asset's book value x 80%:
  `nonCropRequiredCents` (`non-crop-insurance.ts:613`) with
  `COINSURANCE_REQUIRED_PCT = 0.8` (`:60`), so an encoded `requiredCents` equal to
  `sumInsured x 80%` cannot hide under-insurance.
- Premium posts once per policy-year: `settleDueNonCropPremiums`
  (`non-crop-insurance.ts:768`) is called by
  `src/farmbench/engine/finance/lending-night.ts:117`; a `noncrop_premium_paid:<id>:<year>`
  marker makes it once, and the premium is `renewalPremiumCents` with the claim uplift
  (`:246`).
- Unique policy: one encoded record per policy id (`encodeNonCropPolicy` /
  `decodeNonCropPolicy`, `:415-496`), renewal day 1..365 validated.

## Stage 2 - Inspection

- `underwriterInspection` (`non-crop-insurance.ts:274`) derives uplift (0.1 for upkeep
  debt, 0.2 for missing records) and exclusions (`NEGLIGENT_MAINTENANCE`,
  `RECORDS_INADEQUATE`), and refuses renewal when records are missing.
- `inspectNonCropPolicy` (`non-crop-insurance.ts:307`) builds the state-derived inspection
  input from machine condition and persisted records-missing markers, keyed by
  `nonCropInspectionKey`.
- Defect: nothing calls `inspectNonCropPolicy` or `underwriterInspection` - a grep over
  `src/farmbench` finds only their definitions. No tool exposes an inspection, no premium
  reads the uplift, and no policy stores exclusions. The stage fails Exposed/Executed/
  Effective (INS-02).
- Enabling tool: none exists; the intended remediation would be a maintenance action
  (`maintain_machine`) plus records filing, but neither is referenced by the dead helper.
