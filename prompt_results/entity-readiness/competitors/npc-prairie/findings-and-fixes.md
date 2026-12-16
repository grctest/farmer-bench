# Findings and fixes - npc-prairie

## NP-01/NP-02/NP-03 - RESOLVED (do not re-report)

- NAV adjustment applied; capacity/basis/relative-NAV rows are live (source-verified).

## NP-04 - RESOLVED

- `elevatorSlots` sums all four catalog rows (source-verified).

## NP-05 - Aggressive pressure magnitude is provisional (Medium)

- Evidence: 55% contractor share and 1,120 ac are estimate/low provenance (committed-artifact); daily 5 bps is a provisional table value (`DAILY_RETURN_BPS`).
- Fix: calibrate `DAILY_RETURN_BPS.aggressive` and `contractor_capacity_pct` against the contractor pool and register both bands in `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`.
- Regression: positive - a registered band changes the arena NAV in the same direction; negative - absent band keeps the published value.

## NP-06 - No fixed-seed contention proof (High for evidence)

- Fix: unit test asserting that with the prairie NPC booked out, a farm elevator booking is refused or reduced, and that the refusal names an enabling alternative; negative case asserts a closed arena is unchanged.
