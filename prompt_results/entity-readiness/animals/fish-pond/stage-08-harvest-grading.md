# Stage 8 - Harvest execution and product grading

## Verdict

**Partially functional.** Harvest is a real, guarded settlement that writes an integer `fish` inventory lot with a persisted grade derived from pond health. Two defects: the lot is created with no ledger entry and leaves the stocking capital on the books (FP-05), and grade C - which early or stressed harvests reliably produce - is unsellable with no disposal path (FP-06).

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Exposed | `harvest_fish_pond` (151); books a proposed order when none is supplied | `crop-animal-expansion.ts` | source-verified |
| Reachable | Requires a stocked pond, in-season (or carry-over), an `active` harvest work order on the pond field, and `growthDays > 0` | `harvestFishPond` | source-verified |
| Executed | Marks the order complete, removes the pond stock and grow-out fields, keeps the pond structure, writes `residueLb` | `harvestFishPond` | source-verified |
| Quantity | `round(surviving * 1.5 * min(1, growthDays/120))` lb - integer, 0 refused as `NO_SURVIVORS` | `harvestFishPond` | source-verified |
| Grade | `fishGrade(healthPct)`: A >= 85, B >= 70, else C; immature harvest additionally caps at B (< 120 days) or C (< 60 days). Multipliers A 1.1, B 1.0, C 0.85 | `fishGrade`, `FISH_GRADE_MULTIPLIER` | source-verified |
| No caller label | Harvest accepts no health or grade argument; grade comes from persisted `pond.healthPct` | tool entry 151 | source-verified |
| Value | `valueCents = round(lb * 500 * multiplier)` using the catalog-bound `fishProvisionalPrice` | `harvestFishPond` | source-verified |
| Rollback | Any refusal returns the original state: no lot, no order change, no pond change | tool entry 151 | source-verified |
| **No ledger basis** | Harvest posts no ledger entry; the `livestock` asset debit from stocking is not relieved or transferred into the new inventory lot | `harvestFishPond`, `stockFishPond` | source-verified (FP-05) |
| **Unsellable C** | `fishLotConsumptionBlock` refuses any `fish` lot graded C with `UNSOUND_LOT`; no outlet or disposal accepts it, so the 0.85 C multiplier is unreachable | `src/farmbench/engine/animal-enterprises.ts#fishLotConsumptionBlock`, `#sellFish` | source-verified (FP-06) |

## Trace

Harvest is the hinge between biology and inventory. It is guarded well (order, season, stock, growth) and never trusts a caller grade. The lot is integer pounds and carries the grade used later at sale. The two gaps are downstream of the same design: because the lot has no ledger basis, its value is a NAV-only construct; and because C is refused at sale, a bad harvest produces an inert lot rather than a discounted one.

## Findings

- **FP-05 (Medium)** - harvest creates an inventory lot with no ledger transfer from the stocking capital.
- **FP-06 (High)** - grade-C fish are unsellable and undisposable; the published 0.85 multiplier is dead.
