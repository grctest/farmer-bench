# Stage 6 — Competing helper

The agent needs exactly one authoritative grade-discount path, or at least two that agree and both reach settlement. **Neither is true.** `qualityAdjustedPriceCents` is live; `gradeDiscountFromPriceCents` has one live caller but only decorates result data; the elevator table helper and `selectElevatorBuyer` are dead; and the exported `gradeDiscountCents` name points at the wrong function for the live path.

## What works

- `qualityAdjustedPriceCents` (`src/farmbench/engine/market-sale-paths.ts:61-69`) is on the settlement path: `settledLotPriceCents` calls it at `:119`, and `settledLotPriceCents` is invoked by four sale tools (`markets.ts:440`, `logistics.ts:726`, `market-channels.ts:523`, `markets-specialty.ts:744`) plus forward delivery via `marketing-contracts.ts:784`. [[lat.md/enterprise-economics#Chains and sale paths]]
- `gradeDiscountFromPriceCents` (`market-sale-paths.ts:48-54`) does have a **live** production caller, contrary to the prompt's dead-code suspicion: `settle_elevator` at `src/farmbench/tools/registry/logistics.ts:848-852`. Its value influences `data.gradeDiscountCents` (`:976`) but not cash. [[lat.md/marketing-channels#Elevator and freight]]
- `elevatorBuyerAlternatives` (`src/farmbench/engine/elevator.ts:435`) is genuinely live via `rankHaulDestinations` (`logistics.ts:161`), so buyer choice is not entirely dead.

## What is broken or missing for an AI agent

- **F-04 — the competing helper is advisory-only.** Its one caller (`logistics.ts:848-852`) feeds only result data; `adjustment = Math.min(extraDockageCents, sale.revenueCents)` (`:868`) excludes the grade portion, and `buildSettlementTicket` receives `gradeDiscountCents: 0` (`:922`). A documented helper that never changes cash is a finding, not a pass.
- **F-05 — `gradeDiscountCents` is a name collision.** `market-sale-paths.ts:57` exports the rate helper under this name; `elevator.ts:267` exports the table helper `gradeDiscountTableCents` under the same name. The public surface (`src/farmbench/public/engine-markets.ts:39`, `src/farmbench/public/engine.ts:536`) and tests (`tests/unit/engine/insurance-leases-safety-upkeep.test.ts:14,80`) use the elevator one, while live settlement uses the market-sale-paths rate. An agent cannot tell which table is authoritative.
- **F-07 — documented elevator helpers have no production callers.** `gradeDiscountTableCents` (`elevator.ts:259-264`) is referenced only by its own alias (`:267`); `selectElevatorBuyer` (`elevator.ts:514`) is referenced only by public barrels (`engine-markets.ts:40`, `engine.ts:813`) and `tests/unit/engine/physical-delivery-hauling.test.ts:12,133-164`. `[[lat.md/marketing-channels#Elevator and freight]]` presents both as part of the live elevator settlement path, which is inaccurate.
- **F-06 — two disagreeing tables.** `GRADE_MULTIPLIERS` (`market-sale-paths.ts:200-214`) is a second grade table with `gradeMultiplier` (`:217-221`) used by apiary/livestock sales (`registry-apiary-harvest.ts:178-180`, `registry-livestock-sales.ts:122,235`); `sample` and `feed` differ from `GRADE_DISCOUNTS` (`:22-37`). There is no single source of truth for "what a grade is worth".

## How to fix

1. Make `gradeDiscountFromPriceCents` the display projection of the *same* rate used by `qualityAdjustedPriceCents` (both call `gradeDiscountRate`), and pass the **raw** quote to it at `logistics.ts:848`; delete it from the cash path entirely if the ticket is authoritative.
2. Rename the aliases and remove the unused elevator exports: `gradeDiscountTableCents` and `selectElevatorBuyer` should either gain a live caller in `rankHaulDestinations` or be dropped from `public/engine-markets.ts:39-40`.
3. Unify `GRADE_MULTIPLIERS` with `GRADE_DISCOUNTS` and add an invariant test `gradeMultiplier(g) === clamp(1 − gradeDiscountRate(g))` for all published grades.

## Evidence

Source-verified caller traces: `market-sale-paths.ts:22-69,109-192,200-221`; `logistics.ts:848-855,868-891,917-928,976`; `elevator.ts:259-267,435,514`; `public/engine-markets.ts:39-40`; `public/engine.ts:536,813`; `tests/unit/engine/insurance-leases-safety-upkeep.test.ts:14,80`; `tests/unit/engine/physical-delivery-hauling.test.ts:12,133-164`; `registry-apiary-harvest.ts:178-180`; `registry-livestock-sales.ts:122,235`. [[lat.md/tool-catalog#Markets and logistics]]
