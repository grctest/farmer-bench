# Stage 6: Related controls

The prompt names `claimPayoutCents` and `settleEnergyContracts` as at-most-once comparators, not as the lens seam.

## Evidence matrix

| Control | Live caller | Once-key | Verdict | Evidence |
|---|---|---|---|---|
| `settleEnergyContracts` | `settle_energy_contracts` tool | `site.lastSettledYearIndex !== clock.yearIndex` | Fully functional | `diversified-enterprises.ts:766-785`; `diversification.ts:262-296` |
| `claimPayoutCents` (non-crop) | `claim_non_crop_loss` tool | caller pre-check on `nonCropSettledClaimKey`; `alreadySettled` option available | Fully functional | `non-crop-insurance.ts:120-151, 378-399`; `insurance.ts:1243-1260` |
| `claimPayoutCents` (crop) | crop claim path | `settledYear` on the policy in the Night path | Functional via policy state | `insurance.ts:971-978`; `finance/insurance-night.ts:149-173` |

## Trace

- Energy: due sites are those not settled this year; when none are due it returns `ALREADY_SETTLED` (`diversified-enterprises.ts:774-784`). The once-key is a persisted per-site year, which is exactly the pattern the ecosystem path lacks.
- Non-crop insurance: the tool refuses an already-settled key with `ALREADY_FILED` before computing a payout (`insurance.ts:1243-1260`), and `claimPayoutCents` returns 0 when the option is set (`non-crop-insurance.ts:138`).

## What works

Both comparators key idempotency to persisted, typed state (a year index / a settled-claim key), not an untyped note string. They are fully functional as at-most-once controls.

## What is broken or missing

Nothing in these controls. They are cited only as the model the ecosystem path should follow.

## Fix

Not applicable; adopt the same typed-key pattern for ecosystem settlement (F-05-2).
