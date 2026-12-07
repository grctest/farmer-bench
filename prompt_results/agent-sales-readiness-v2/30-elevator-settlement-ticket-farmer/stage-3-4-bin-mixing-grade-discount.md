# Stage 3-4 - Bin mixing and grade discount

Does mixing lots change the ticket grade/price, and does `gradeDiscountFromPriceCents` agree with the live ticket discount?

## Evidence matrix

| Item | Source symbol | Evidence class | Result |
|---|---|---|---|
| Mixing downgrade | `binGradeAfterMixing` [[src/farmbench/engine/elevator.ts#binGradeAfterMixing]] (elevator.ts:848-865); called logistics.ts:1694 | source-verified | Real grade change |
| Moisture spread source | logistics.ts:1637-1668 (mates sharing `originStructureId`/`storageStructureId`) | source-verified | State-derived |
| Separate mixing dockage | `binMixingDockageCents` logistics.ts:1775-1779; charged at 1858-1859/1880-1903 | source-verified | Cash deduction |
| Grade discount helper | `gradeDiscountFromPriceCents` [[src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents]] (market-sale-paths.ts:385) | source-verified | Live |
| Live callers | [[src/farmbench/tools/registry/logistics.ts#logisticsToolEntries]] line 1839; `settlementTicketForLot` [[src/farmbench/engine/elevator.ts#settlementTicketForLot]] line 1067 | source-verified | On settlement path |
| Ticket grade line | logistics.ts:1839-1857 (`canonicalGradeHaircutCents`, `gradeHaircutCents`) | source-verified | Printed |

## Trace

- Mixing with a moisture spread >2 pts steps the grade down (`binGradeAfterMixing`), and `settledPricing` (logistics.ts:1709-1749) uses that lowered `effectiveGrade`, so the paid price falls. The ticket also prints a grade-discount line.
- `gradeDiscountFromPriceCents` is definitely live (logistics.ts:1839, elevator.ts:1067); the prompt's suspicion that it is an uncalled calculator is **not confirmed**.
- `binMixingDockageCents` is a second cash deduction for the same moisture spread.

## What is broken/missing

Bin mixing is penalized twice: once through the grade-based price haircut and once through the explicit `bin_mixing_dockage` cash adjustment (E30-3). If both are intentional they must be documented as stacking; otherwise remove the dockage line or the grade step.
