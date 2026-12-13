# Stage 2 - Coinsurance

Does a bin at half the 80% requirement recover only the documented fraction via
`coinsurancePenaltyFactor`?

- Probe command (intended): `bun run farmbench smoke --seed 1`, write a policy at 40% of a
  structure's value, record a qualifying event, claim, and compare the payout with
  `loss * 0.5` less the deductible.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/non-crop-insurance.ts#COINSURANCE_REQUIRED_PCT` :60,
  `#coinsurancePenaltyFactor` :67-80, `#coinsurancePayoutCents` :35-57,
  `#deductiblePayoutCents` :83-97, `#claimPayoutCents` :120-151,
  `#nonCropRequiredCents` :613-629, `#insuredAssetValueCents` (private) :574-603.
- `src/farmbench/tools/registry/insurance.ts:1352-1365` (stored carried/required),
  :1581-1590 (claim uses live required).

## Verdict: works with a valuation caveat

- `coinsurancePenaltyFactor(sumInsured, replacementValue)` is
  `min(1, sumInsured / (replacementValue * 0.8))`; at half the requirement it returns 0.5,
  matching the documented example.
- `coinsurancePayoutCents` applies that share to the loss and caps the result at
  `min(carried, sumInsured)`; `deductiblePayoutCents` subtracts the deductible afterwards.
- The claim path recomputes the requirement from the insured asset's value
  (`nonCropRequiredCents` with `perilBacked: true` for incident/event evidence), so the
  persisted `sumInsured * 0.8` record cannot waive under-insurance.

Caveat (F68-04): the "replacement value" is the machine's `fullConditionValueCents ??
resaleValueCents` or the structure's `resaleValueCents` - a resale/book value, not a
replacement cost. The 80% coinsurance test is therefore measured against a lower number
than the cost to replace the bin, which weakens the penalty.

Fix: use a published replacement-cost basis for the coinsurance denominator.

Findings: F68-04.
