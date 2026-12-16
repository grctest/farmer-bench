# Derived transfer id and daily intake cap

Covers `lat.md/community-welfare.md#Community standing` (committed-artifact) against source
(source-verified).

## Transfer id

`deriveDonationTransferId(state, neighbourId, sourceId)`
(`src/farmbench/engine/community.ts:265`) is
`donation-<year>-<day>-<neighbour>-<sourceId>`: engine clock and ids only, no caller text and
no quantity. `donationPreconditions` scans the persisted `FoodBankIntakeState.donations`
for the same id and returns `DUPLICATE_DONATION` before inventory or cash moves. A replay
with a changed quantity therefore hits the same id and is refused; a later day is a new id
but the lot has already been consumed.

## Daily cap

`FOOD_BANK_DAILY_INTAKE_CAP_UNITS` (`src/farmbench/engine/state/community-state.ts:58`) is
1,000 units, restored each Night by `resetFoodBankIntake` and accepted only in the published
morning/afternoon/evening phases. `commitDonation`
(`src/farmbench/tools/registry/community.ts:341`) decrements `remainingUnits` by the units
consumed, and `assertFoodBankIntake`
(`src/farmbench/engine/state/invariants-community.ts`) requires `dailyCapUnits` to equal the
published constant and caps receipts, so a persisted state cannot raise its own allowance.

## Observed outcome

One physical lot is donated at most once, and the day's total is bounded. A second attempt is
`DUPLICATE_DONATION` or `INTAKE_CAPACITY_EXCEEDED`.
