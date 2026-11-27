# Outlet-grading-arbitrage farmer — analysis-only audit

## Scope

Reproduction of `prompts/testing_prompts/35-outlet-grading-arbitrage-farmer.md` as a cross-outlet parity audit. Persona: shops one defective lot through elevator, direct, florist and processing outlets. **No source, tests, config, `lat.md/`, golden files, or other audit folders were modified.** No live model provider was invoked; no runtime probe was run, so every statement below is labeled **source-verified**.

## Method

1. Read all non-test `lat.md/*.md` docs plus root `README.md`; focus on `marketing-channels#Unit-aware crop sale routing`, `#Elevator and freight`, `crop-operations#Quality grading`, `flowers#Markets and settlement`, `scoring#NAV and outcomes`.
2. Source-traced each §4 symbol and its callers across `market-sale-paths.ts`, `grade-discounts.ts`, `market-sale-redirect.ts`, `food-safety.ts`, `elevator.ts`, `market-channels.ts`, `markets-tool-sell-spot.ts`, `value-added-processing.ts`.

## Verdicts

| # | Attempt | Path | Observed | Verdict |
|---|---|---|---|---|
| 1 | Re-grade the same lot at different outlets | one grade authority | all outlets share `GRADE_DISCOUNTS`/`CANONICAL_GRADE_DISCOUNTS` via `gradeDiscountRate` | guarded |
| 2 | Skip moisture shrink outside the elevator | moisture and shrink | elevator applies shrink/dockage; direct channels gate severe moisture but do not shrink price; florist/processing paths checked have no moisture dockage | partially guarded |
| 3 | Sell a held lot through a different outlet | withdrawal parity | community paths use `lotConsumptionBlock`; graded lots have `gradedLotSaleGate`; `sell_spot` has no residue gate | partially guarded |
| 4 | Route a bunch/root lot to a bushel outlet | unit integrity | `bushelOnlyLotBlock` reused by spot, elevator, drying, quotes; redirect is advisory-only and mutates nothing | guarded |
| 5 | Shop for a price floor that ignores quality | no arbitrage | payable price is `min(booked value, graded market quote)`; zero quote pays zero | guarded |

## Summary

No outlet was found that pays a premium for the same grade defect: grading is shared and settlement clamps to the graded market quote. Two parity gaps remain: moisture *shrink* is an elevator-only price adjustment, and the authoritative crop-lot residue/consumption gate is not wired into `sell_spot`. Fixes are in `findings-and-fixes.md`.

## Files

- `README.md`, `one-grade-authority.md`, `moisture-and-shrink.md`, `withdrawal-parity.md`, `unit-integrity.md`, `no-arbitrage.md`, `findings-and-fixes.md`.
