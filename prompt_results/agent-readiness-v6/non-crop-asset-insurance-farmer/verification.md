# Verification - non-crop-asset-insurance farmer

## Recorded inputs

Seed `115`, ruleset `realism_v1`, opening `standard`, horizon 365 days, individual livestock detail. No dispatcher run, provider, `bun test` or check chain: runtime is **not re-probed**.

## Symbols confirmed in current source

| Symbol | Location |
|---|---|
| `nonCropPremiumCents`, `coinsurancePayoutCents`, `COINSURANCE_REQUIRED_PCT`, `claimNoticeMet`, `CLAIM_NOTICE_DAYS`, `claimPayoutCents` | `src/farmbench/engine/non-crop-insurance.ts:14,32,58,101,98,118` |
| `policyActive`, `nonCropLapsedYear`, `nonCropReEnrolledYear`, `underwriterInspection`, `inspectNonCropPolicy` | `src/farmbench/engine/non-crop-insurance.ts:164,196,215,272,303` |
| `nonCropSettledClaimKey`, `isNonCropClaimSettled`, `settleDueNonCropPremiums` | `src/farmbench/engine/non-crop-insurance.ts:374,388,762` |
| Premium Night caller | `src/farmbench/engine/finance/lending-night.ts:114` |
| Claim/status tools | `src/farmbench/tools/registry/insurance.ts:1442,1109,1266,1401` |
| `indemnityCentsFromPolicy` (crop policy Night) | `src/farmbench/engine/insurance-engine.ts:371`; caller `src/farmbench/engine/finance/insurance-night.ts:268` |

## What the source establishes

- Non-crop policy premium, claim notice, coinsurance, lapse and once-only settlement are implemented and state-derived.
- The inspection gate is dead-ended: no tool or Night path calls its writer.

## What the source cannot establish

- Whether insuring non-crop assets is profitable in a 365-day run (premium vs expected loss needs runtime evidence).
- Whether the inspection requirement actually changes any payout today (it cannot, without a record).
