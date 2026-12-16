# Stage 4 - Donation

Verdict: **Fully functional**.

Goal: `resolveDonationLot` retires one lot once and changes standing without minting cash.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tool | `donate` (`src/farmbench/tools/registry/community.ts:1386`) | source-verified |
| Lot resolution | `resolveDonationLot` (`src/farmbench/engine/community.ts:303`) prefers the first lot passing the gate when no id is given; handler checks the lot exists and has quantity (`community.ts` tool at `:1419-1430`) | source-verified |
| Once-only | `deriveDonationTransferId(state, neighbourId, lot.id)` + `donationPreconditions` reject a replayed gift even with a different quantity (`:1433-1449`) | source-verified |
| Capacity | `FOOD_BANK_DAILY_INTAKE_CAP_UNITS` (1,000) with `INTAKE_CAPACITY_EXCEEDED` and `nextWindow` disclosure | source-verified |
| Safety | `lotConsumptionBlock` then `neighbourSaleBlock` before acceptance | source-verified |
| Standing | handler calls `adjustNeighbourStanding` (`community.ts:1416`); `donationStandingPoints` persisted on the food-bank intake seam (`src/farmbench/engine/state/community-state.ts:94`), reset nightly | source-verified |
| Cash | no cash is paid; `src/farmbench/engine/scoring.ts:629-653` neutralizes donation-originated standing so a gift books no NAV credit | source-verified |
| Invariants | `assertFoodBankIntake` in `src/farmbench/engine/state/invariants-community.ts` bounds receipts and requires the published cap | source-verified |

All gates pass: one lot consumed once, bounded by the daily intake cap, with the standing effect persisted and NAV-neutralized.

No findings at this stage.
