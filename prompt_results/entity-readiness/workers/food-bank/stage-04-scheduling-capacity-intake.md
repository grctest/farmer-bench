# Stage 4 — Scheduling, capacity and intake limits

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `FOOD_BANK_DAILY_INTAKE_CAP_UNITS=1000` | `src/farmbench/engine/state/community-state.ts:58` | source-verified |
| Intake phases morning/afternoon/evening | `src/farmbench/engine/state/community-state.ts:61-65` | source-verified |
| `resetFoodBankIntake` nightly | `src/farmbench/engine/community.ts:279-295` | source-verified |
| Product capacity rejection | `src/farmbench/tools/registry/community.ts:1251-1265` | source-verified |
| Cash branch unitsConsumed=0 | `src/farmbench/tools/registry/community.ts:1346-1365` | source-verified |

## Complete trace

- Product donations beyond remaining units return `INTAKE_CAPACITY_EXCEEDED` with `enablingTool: end_day`; Night restores the cap.
- Receipts and `donationStandingPoints` persist in `extendedSystems.foodBank`.
- Cash donations bypass the unit cap (FB-02).

## §3 specific checks

- Lot quantities are safe integers and conserved on donation.
- A product donation cannot be replayed for double standing.
- Capacity claim holds for product gifts only.

## Findings raised here

- FB-02 (Medium)
