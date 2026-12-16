# Stage 2 - Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Daily cap | `FOOD_BANK_DAILY_INTAKE_CAP_UNITS = 1_000` (`src/farmbench/engine/state/community-state.ts:58`) reset each Night by `resetFoodBankIntake` (`community.ts:325`) | source-verified |
| Phase gate | `FOOD_BANK_INTAKE_PHASES` morning/afternoon/evening (`community-state.ts:61`) | source-verified |
| Safety gate | `resolveDonationLot` reuses `lotConsumptionBlock` (`community.ts:303`; `lat.md/community-welfare.md`) | source-verified (documented) |

## Trace

- Mutation: inventory lot removed, standing points added
- Symbols: `resolveDonationLot`, `resetFoodBankIntake`
- Class: source-verified

## Assessment

Pass: capacity is a published constant, not a caller value.
