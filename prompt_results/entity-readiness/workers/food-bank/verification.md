# Verification - food bank

## Fixed setup
Seed 42, current ruleset, "standard diversified farm", 365 days. Runtime **not re-probed**.

## Verified from source
- `neighbour-foodbank` identity (kind `food_bank`, 3.1 km south, standing 50), uniqueness and
  classification.
- `donate` preconditions (kind, town distance, authority, phase, replay), intake cap, safety gates.
- No cash/receivable on product donation; cash donation is a distinct charity expense.
- NAV neutralization of donated standing and the persisted receipt invariant.
- Night reset preserves receipt/standing history.
- `trade_with_neighbour` does not accept the food bank.

## Could not verify
- A dispatcher path succeeding at runtime, or any 365-day economics.
- Whether `trade_with_neighbour` for food banks was ever intended (no design doc states it).

## Queries used
`rg "FOOD_BANK_INTAKE_PHASES|FOOD_BANK_DAILY_INTAKE_CAP_UNITS|donationStandingPoints|DonationRecord|FoodBankIntakeState|donations"`,
`rg "donationOutletDecision|deriveDonationTransferId|FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT|foodBank"`,
`rg "resetFoodBankIntake"`, `rg "assertFoodBankIntake|assertCoopState"`.

## Evidence classes
source-verified: all stage claims and findings. committed-artifact: none. runtime-probed: none.
historical: none relied upon.
