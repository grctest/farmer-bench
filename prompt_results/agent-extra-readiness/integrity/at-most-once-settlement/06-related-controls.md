# Stage 6 — Related controls

## Question

Are `claimPayoutCents` and `settleEnergyContracts` live as at-most-once comparators?

## Evidence

- **Source-verified:** `src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents:118` live callers `tools/registry/insurance.ts:795,1106`; settled-claim keys `#nonCropSettledClaimKey:334` and `#nonCropClaimCountKey:324` provide the one-off guard.
- **Source-verified:** `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts:754` live caller `tools/registry/diversification.ts:224`; `ENERGY_SETTLEMENT_DAYS:277` and record stamps provide the annual settlement gate.
- **Runtime-probed:** not exercised in this audit (scope guardrail says these are comparators, not the lens seam); live-caller evidence only.

## Verdict

**Live comparators with callers.** No finding at this stage.
