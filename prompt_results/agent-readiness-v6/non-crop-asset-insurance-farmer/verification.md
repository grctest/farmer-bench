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

## Enhancement pass

Re-verified against current source (no runtime probe; seed 42 / current ruleset / standard diversified farm / 365 days remains the fixed setup):

- INS-03 asset fallback: `non-crop-insurance.ts:659-664` (source-verified).
- INS-01 caller `lossDay`: `insurance.ts:1166` -> `claimNoticeMet` at `:1264`; readout repeats it at `:920-934,966` (source-verified).
- INS-02 dead inspection: `inspectNonCropPolicy` (`non-crop-insurance.ts:307-330`) has no caller; `underwriterInspection` only in `public/engine.ts:864`, `public/engine-production.ts:28`, `api-manifest.json:1031` (source-verified).
- INS-04: `nonCropPremiumPaidKey` written at `non-crop-insurance.ts:748-749,813`, read nowhere; `policyActive` `:166-195`; claim `insurance.ts:1272-1289` (source-verified). Scope extended rather than severity changed.
- NEW-01: incident branch `non-crop-insurance.ts:608-633`; `IncidentState` has no asset binding (`emergency-response.ts:302-318`).
- NEW-02: `enroll_non_crop_policy` overwrite at `insurance.ts:1078-1081`.
- Corrected trace pointer: `settleDueNonCropPremiums` is imported at `lending-night.ts:52` and called at `:127` (stage-1 and stage-5 now cite `:127`).
- `indemnityCentsFromPolicy` Night caller confirmed at `finance/insurance-night.ts:268` (the prompt's `:241` is stale).

Could not be re-verified: seeded peril mix, actual payouts and profitability on seed 42 (runtime not re-probed); whether any incident kind is asset-bound at runtime.

Read/grep queries used: `inspectNonCropPolicy|underwriterInspection|nonCropInspectionKey`, `settleDueNonCropPremiums|nonCropPremiumPaidKey|nonCropSettledClaimKey|isNonCropClaimSettled` across `src/farmbench`; direct reads of `engine/non-crop-insurance.ts`, `tools/registry/insurance.ts`, `engine/finance/insurance-night.ts`, `engine/emergency-response.ts` and `engine/state/advanced-systems-state.ts`.

Evidence classes: source-verified only; no committed-artifact or runtime-probed claim was added.
