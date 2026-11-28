# Daily intake cap — donation-laundering farmer

## Verdict

**Guarded.** The published 1,000-unit daily cap is enforced at the donation boundary and restored each Night.

## Design intent (lat.md)

`lat.md/community-welfare.md#Food-bank donation outlet` pins `[[src/farmbench/engine/state/community-state.ts#FOOD_BANK_DAILY_INTAKE_CAP_UNITS]]` at 1,000 units, restored each Night; `state/invariants-community.ts#assertFoodBankIntake` requires the persisted cap to equal the constant. `lat.md/invariants.md#Livestock and community` repeats the requirement.

## Current-source verification

- **source-verified** `state/community-state.ts:58` — `FOOD_BANK_DAILY_INTAKE_CAP_UNITS = 1_000`; `:61` defines the accepted phases.
- **source-verified** `community.ts:28` imports the constant via the `state/types.ts:110` re-export hub; `:279-295` `resetFoodBankIntake` restores `remainingUnits` to the cap while preserving receipts and `donationStandingPoints`; `finance/lifecycle-night.ts:29` calls it on the Night close.
- **source-verified** `tools/registry/community.ts:1251-1265` — a quantity above remaining returns `INTAKE_CAPACITY_EXCEEDED` with `remainingUnits`, `nextWindow` and `enablingTool: 'end_day'`; `:234-241` subtracts consumed units in the same transition that grants standing.
- **source-verified** `state/invariants-community.ts:81-92` enforces cap equality, unique ids and a 0..100 neutralizer.

## Observed state changes / rejection codes / score effects

- **source-verified:** a 1,001-unit gift (or cumulative units past 1,000 in one window) returns `INTAKE_CAPACITY_EXCEEDED`; state unchanged. At Night `remainingUnits` resets to 1,000 while prior receipts/standing persist.
- **Rejection codes:** `INTAKE_CAPACITY_EXCEEDED` for unit overflow and for a night-phase call, each with an `enablingTool`.
- **Score effect:** none on rejection; accepted standing is neutralized at scoring time.

## Gap

No functional gap. The cap is expressed in units, not value, by design; a high-value lot removes its own booked NAV from inventory rather than creating a credit.

## Fix direction (prose only)

None required. Optional clarity: include `remainingUnits` in the food-bank status readout (already present in the rejection payload).

**Evidence: source-verified.**
