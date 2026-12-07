# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed**.

## What was verified

- Read the non-test Markdown directly under `lat.md/` for insurance, finance Night settlement, enterprise economics and events, plus root README/CHANGELOG where relevant.
- Traced `enroll_non_crop_policy`, `get_non_crop_insurance`, `renew_non_crop_policy` and `claim_non_crop_loss` in `src/farmbench/tools/registry/insurance.ts`.
- Traced `coinsurancePayoutCents`, `claimNoticeMet`, `underwriterInspection`, `inspectNonCropPolicy`, `nonCropLapsedYear`, `deriveNonCropLossCents` and `settleDueNonCropPremiums` in `src/farmbench/engine/non-crop-insurance.ts`.
- Confirmed `indemnityCentsFromPolicy` has a Night caller at `src/farmbench/engine/finance/insurance-night.ts:268` (the prompt note's line 241 is stale).
- Confirmed INS-01 and INS-02 remain open at their current owners, and found INS-03/INS-04.

## What was not verified

- No dispatcher or 365-day run was executed; no bun test, check chain or model provider was used.
- The actual seeded peril mix and profitability on seed 42 are **not established**.
- No committed artifact was used to prove current runtime behavior.

## rg/grep queries used

- `noncrop|non-crop|nonCrop|underwriter|inspection|claimNoticeMet|coinsurance|lossDay` in `src/farmbench/tools/registry/insurance.ts` and `src/farmbench/engine/finance/insurance-night.ts`.
- `inspectNonCropPolicy|underwriterInspection|nonCropInspectionKey` across `src/farmbench`.
- `noncrop|non-crop|nonCrop|underwriter|inspection|claimNoticeMet|coinsurance|lossDay` across `src/farmbench`.

## Evidence summary

- Stage 1: policy rate authority works; coverage/deductible are agent elections.
- Stage 2: not functional (INS-02).
- Stage 3: not functional as an actual-loss gate (INS-03).
- Stage 4: partially functional (INS-01).
- Stage 5: partially functional (INS-04).

Overall: **Partially functional**; economic result **not verifiable** without an authorized fixed-seed probe.
