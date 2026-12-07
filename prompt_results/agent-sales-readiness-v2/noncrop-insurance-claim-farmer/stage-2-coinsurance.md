# Stage 2 — Coinsurance

Does a bin at half the 80% requirement recover only the documented fraction via `coinsurancePenaltyFactor`?

**Result: partial / advisory-only penalty.**

## Probe

- Command (not executed): `bun run farmbench -- --seed 42 --scenario standard --days 365`
- Fixed seed: 42. Ledger delta: not measured.

## Evidence matrix

| Claim | Source symbol | file:line | Evidence class |
| --- | --- | --- | --- |
| Published 80% coinsurance requirement | `COINSURANCE_REQUIRED_PCT` | src/farmbench/engine/non-crop-insurance.ts:60 | source-verified |
| `coinsurancePenaltyFactor = min(1, sumInsured/(replacement×0.8))` | `coinsurancePenaltyFactor` | src/farmbench/engine/non-crop-insurance.ts:67-80 | source-verified |
| Payout uses `coinsurancePayoutCents(loss, carried, required, max)` instead | `deductiblePayoutCents` → `claimPayoutCents` | src/farmbench/engine/non-crop-insurance.ts:83-97, 120-151 | source-verified |
| `requiredCents` is derived from **sum insured**, not replacement value | enrollment | src/farmbench/tools/registry/insurance.ts:1066 | source-verified |
| `carriedCents` is caller-supplied, capped at sum insured | enrollment | src/farmbench/tools/registry/insurance.ts:1062-1065 | source-verified |
| `coinsurancePenaltyFactor` only appears in the status helper | status | src/farmbench/engine/non-crop-insurance.ts:874-878 | source-verified |

## Trace notes

With the typical `carried = sumInsured` and `required = sumInsured × 0.8`, the payout ratio `carried/required` is 1.25, clamped to 1, so no coinsurance haircut is ever applied. Under-insuring (a small `sumInsured`) actually lowers `required`, so it is not penalized. `coinsurancePenaltyFactor` is computed only for the (unused) status helper and never reaches settlement. See F68-2.
