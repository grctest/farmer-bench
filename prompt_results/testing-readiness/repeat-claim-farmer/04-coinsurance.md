# 04 — Coinsurance

## Intent (docs)

`lat.md/enterprise-economics.md#Upkeep, insurance, and lending`: non-crop cover is punitive when underinsured — `coinsurancePenaltyFactor` pays `sumInsured / (replacement × 0.8)`, so a bin carried at 50% of the 80% requirement recovers 62.5%; `COINSURANCE_REQUIRED_PCT` sets the coverage share.

## Source path

- `COINSURANCE_REQUIRED_PCT` — `src/farmbench/engine/non-crop-insurance.ts:58` = `0.8`.
- `coinsurancePenaltyFactor` — `src/farmbench/engine/non-crop-insurance.ts:65` — returns `min(1, max(0, sumInsuredCents / (replacementValueCents × requiredPct)))`.
- `coinsurancePayoutCents` — `...:32` — multiplies the loss by `carriedCents / requiredCents`, capped by `maxRecoveryCents`.
- `deductiblePayoutCents` — `...:81` — applies coinsurance then subtracts the deductible.
- `claimPayoutCents` — `...:118` — calls the payout helper with state-derived annual cap and carry values; `claim_non_crop_loss` — `src/farmbench/tools/registry/insurance.ts:1696` — supplies `nonCropRequiredCents` (asset replacement value × 0.8 where the asset is known, `...:678`).

## Observed runtime behaviour (seed `1`)

| Check | Result |
|---|---|
| `coinsurancePenaltyFactor(50000, 100000)` | `0.625` |
| `coinsurancePayoutCents(100000, 50000, 80000, 50000)` | `50000` |
| `BIN-COINSURE` policy (100,000c machine, 50,000c sum insured and carried, 0 deductible, 80% requirement = 80,000c) | `enroll_non_crop_policy` `OK` |
| `claim_non_crop_loss` on an active `hail` event (loss 50,000c after the sum-insured cap) | `OK`; `documentedLossCents:50000`, `payoutCents:31250` (50,000 × 0.625), `noticeMet:true`, `lossDaySource:'event'` |

The runtime payout is 31,250c, i.e. 62.5% of the 50,000c documented loss, matching the published 50/80 ratio. A full 100,000c loss with a 50,000c maximum recovery would pay the 50,000c cap after coinsurance (`coinsurancePayoutCents` result), so the factor reduces the loss rather than allowing the sum insured to be paid in full.

## State changes, rejection codes and score effect

- Accepted claim: one balanced `cash`/`other_income` posting of 31,250c; annual paid marker advances to 31,250c of the 50,000c annual cap; NAV +31,250c.
- No caller amount can raise the payout: a supplied `lossCents` above the sum insured is rejected as `INVALID_AMOUNT` (observed earlier in the probe when the hint exceeded the 50,000c sum insured).
- A late notice pays nothing (see [02-notice-window.md](02-notice-window.md)), so coinsurance only applies to an otherwise valid claim.

## Status

- Evidence class: `runtime-probed` (seed `1`) + `source-verified`
- Outcome: **pass** — `coinsurancePenaltyFactor` reduces the indemnity to the documented 62.5% share.
