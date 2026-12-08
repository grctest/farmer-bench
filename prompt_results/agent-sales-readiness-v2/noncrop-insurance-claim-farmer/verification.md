# Verification — noncrop-insurance-claim farmer

## Fixed evidence setup

- Seed: 42 (shared brief; prompt example `--seed 1`). Current ruleset. Opening scenario "standard diversified farm". Horizon 365 days.
- **No dispatcher probe was run**; runtime behaviour marked **not re-probed**.

## Verified (source-verified)

- Encode/decode/find round-trip (src/farmbench/engine/non-crop-insurance.ts:415-508).
- Coinsurance helpers and the 80% constant (src/farmbench/engine/non-crop-insurance.ts:35-97).
- Notice window (src/farmbench/engine/non-crop-insurance.ts:100-117).
- Payout assembly (src/farmbench/engine/non-crop-insurance.ts:120-151).
- Loss derivation incl. asset fallback (src/farmbench/engine/non-crop-insurance.ts:598-698).
- Enrollment terms (src/farmbench/tools/registry/insurance.ts:1026-1102).
- Read and claim tools (src/farmbench/tools/registry/insurance.ts:900-1024, 1144-1374).
- Event magnitude/loss (src/farmbench/engine/events-breadth.ts:56-149).
- Night premium caller (src/farmbench/engine/finance/lending-night.ts:127).

## Not verified

- Exact cash/NAV delta over a 365-day run (no probe).
- Whether an event/incident is guaranteed to occur in a given seed so that a claim is reachable end-to-end without the asset fallback.

## Queries used

- `claimPayoutCents|claimNoticeMet|coinsurancePenaltyFactor|deriveNonCropLossCents|resolveNonCropLoss|settleDueNonCropPremiums|nonCropPolicyStatus|eventMagnitude|eventLossCents`
- `settleDueNonCropPremiums` (confirmed the Night caller in `finance/lending-night.ts` after a directory-wide grep missed it)
- `coinssurance`-related reads of `non-crop-insurance.ts`

The environment's directory-wide grep returned incomplete results for some patterns; the "not called" claim for `coinsurancePenaltyFactor` rests on reading both the status helper and the payout chain, not on grep alone.

## Evidence-class summary

- source-verified: all material claims.
- runtime-probed: none.

## Enhancement pass

- Re-verified from current source: encode/decode/find and the settled-claim key (src/farmbench/engine/non-crop-insurance.ts:378-508), coinsurance/notice/payout helpers (:35-151), asset value and loss derivation (:574-698), premium Night pass (:734-831), status helper (:846-883), read/claim/enroll tools (src/farmbench/tools/registry/insurance.ts:912-1024, 1035-1101, 1153-1374), Night caller (src/farmbench/engine/finance/lending-night.ts:127).
- New: NEW-01 (enrollment accepts unclaimable terms; the lifecycle driver enrolls carried=0) - source-verified at registry/insurance.ts:1051-1066, non-crop-insurance.ts:140-149, runner/lifecycle-drivers.ts:1081-1084.
- Fixes improved: F68-2 (penalty must reach payout for existing policies) and F68-4 (private accessor; settled key).
- Could not verify: any 365-day cash/NAV delta and whether a given seed produces a claimable event (no dispatcher probe; runtime not re-probed).
- Queries used: grep for `coinsurancePenaltyFactor`, `nonCropPolicyStatus`, `settleDueNonCropPremiums`, `enroll_non_crop_policy|carriedCents`; reads of the listed source and stage files.
- Evidence-class summary: source-verified for all re-checked and new claims; runtime-probed none.
