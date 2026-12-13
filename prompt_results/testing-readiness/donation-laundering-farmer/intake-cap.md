# Path: daily intake cap

Scope: whether the food-bank intake cap bounds accepted units per day. Docs:
`lat.md/community-welfare.md#Community standing` (food-bank outlet),
`lat.md/invariants.md#Livestock and community`.

## Authority

- `FOOD_BANK_DAILY_INTAKE_CAP_UNITS = 1_000`
  (`src/farmbench/engine/state/community-state.ts:58`), re-exported through
  `state/types.ts` and imported by `community.ts:30`.
- Accepted phases are `morning`/`afternoon`/`evening`
  (`FOOD_BANK_INTAKE_PHASES`, `community-state.ts:61-65`); the tool is
  registered `phase: 'M/A/E'`
  (`src/farmbench/tools/registry/community.ts:1383`).
- `FoodBankIntakeState` persists `dailyCapUnits`, `remainingUnits`, reset
  stamps, `donationStandingPoints` and `donations`
  (`src/farmbench/engine/state/community-state.ts:99-105`).

## Enforcement

- Night reset: `resetFoodBankIntake` runs in the Night lifecycle
  (`src/farmbench/engine/finance/lifecycle-night.ts:29`) and restores
  `dailyCapUnits` and `remainingUnits` to the published cap
  (`src/farmbench/engine/community.ts:349-356`).
- Product gift: `quantity > remainingUnits` ->
  `INTAKE_CAPACITY_EXCEEDED` with `enablingTool: 'end_day'`
  (`src/farmbench/tools/registry/community.ts:1446-1460`).
- Cash gift: `intakeUnits = ceil(amountCents / FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT)`
  (rate `100` cents/unit, `src/farmbench/tools/registry/community.ts:114`);
  `intakeUnits > remainingUnits` -> `INTAKE_CAPACITY_EXCEEDED`
  (`:1550-1567`).
- Debit: `commitDonation` subtracts `unitsConsumed` from `remainingUnits`
  (`:357-361`).
- Invariant: `assertFoodBankIntake` requires `remainingUnits` to be a safe
  integer in `0..dailyCapUnits` and `dailyCapUnits` to equal the published cap,
  so a persisted seam cannot raise its own allowance
  (`src/farmbench/engine/state/invariants-community.ts:75-95`).

## Assessment

PASS. The cap is enforced per donation against the persisted day window and is
re-validated by the invariant hub. A caller cannot pass a larger cap; the only
input is the amount/quantity, which must fit the remaining units.

Runtime behaviour not re-probed.
