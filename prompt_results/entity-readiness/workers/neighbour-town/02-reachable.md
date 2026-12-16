# Stage 2 - Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Donation distance gate | `TOWN_DONATION_MAX_DISTANCE_KM = 5` (`community.ts:104`), town is 2.5 km away | source-verified |
| Transfer idempotency | `deriveDonationTransferId` (`community.ts:265`) | source-verified |
| Daily cap | `FOOD_BANK_DAILY_INTAKE_CAP_UNITS = 1_000` (`src/farmbench/engine/state/community-state.ts:58`) | source-verified |

## Trace

- Mutation: inventory gift, standing points
- Symbols: `donationOutletDecision`
- Class: source-verified

## Assessment

Pass.
