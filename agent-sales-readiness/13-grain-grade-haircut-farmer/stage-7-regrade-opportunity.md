# Stage 7 — Regrade opportunity

The agent needs a real way to improve a lot's grade before sale and to see that improvement change realized price. **This stage works mechanically but is not agent-discoverable.** Drying a `high moisture` lot regrades it to `US No. 2`/`US No. 3`, which lowers the rate from 12% to 2%/5% and therefore raises the graded price floor; however no tool quotes the uplift, and `settle_elevator` can force a `sample` grade back on a suspect lot.

## What works

- **F-10 — drying regrades real state.** `grainGradeAfterDrying` (`src/farmbench/engine/crop-quality.ts:798-807`) maps `high moisture ≤15% → 'US No. 2'`, `≤18% → 'US No. 3'`. It has live callers in the dryer engine (`src/farmbench/engine/drying.ts:247,656`) and the storage tool (`src/farmbench/tools/registry/storage.ts:478,608`), where the returned grade is written onto the lot. `manage_storage action=dry_batch` is reachable through the dispatcher — the scripted driver uses it before selling (`src/farmbench/runner/scripted.ts:565-577`). [[lat.md/marketing-channels#Elevator and freight]]
- The uplift is real at settlement: `GRADE_DISCOUNTS['high moisture'] = 0.12`, `'US No. 2' = 0.02`, `'US No. 3' = 0.05` (`src/farmbench/engine/market-sale-paths.ts:22-37`). Because `settledLotPriceCents` uses `qualityAdjustedPriceCents(quote, lot.grade)` as a floor/cap (`:119,152-184`), the regrade raises the floor from 88% to 98%/95% of the engine quote, and `sellSpotLot` posts that higher price to cash (`src/farmbench/engine/markets.ts:419-484`).
- Storage aging can also regrade automatically: `grainGradeAfterStorageDays` (`crop-quality.ts:809-828`) is called from `advanceStoredCropQuality` (`:410,445`), which runs nightly (`agronomy.ts:1410`). Root-crop equivalents flow through `regradedRootGrade` (`application-constraints.ts:1368-1386`). [[lat.md/crops#Crop quality and rotation memory]]

## What is broken or missing for an AI agent

- **No regrade economics tool.** `grainGradeAfterDrying` is never called with a price, so no tool reports "drying this lot raises its price floor by X cents". The agent must infer the gain from two internal tables that no tool exposes (F-02). [[lat.md/tool-catalog#Markets and logistics]]
- **Regrade can be undone by inspection.** `settle_elevator` forces `grade: 'sample'` when `mycotoxinRiskIndex ≥ 50` (`src/farmbench/tools/registry/logistics.ts:716-722,755-757`), and `sell_spot` does the same (`markets.ts:428-436`); `sample` carries a 15% haircut (`market-sale-paths.ts:36`). The agent has no pre-sale signal that this downgrade will fire (`mycotoxinRisk` appears only in result data, `logistics.ts:987`, `markets.ts:667`).
- **F-03 — the visible ticket hides the uplift.** `buildSettlementTicket` is called with `gradeDiscountCents: 0` (`logistics.ts:917-928`), and `sell_spot` returns no ticket at all, so a before/after cash comparison is the only way to verify the regrade paid.
- **F-06 — inconsistent grade semantics.** A regraded grain lot priced through `GRADE_DISCOUNTS` ('sample' = 85% of quote) is priced differently from a 'sample' product lot through `gradeMultiplier` (60%, `market-sale-paths.ts:200-221`), so cross-enterprise comparisons mislead.

## How to fix

1. Add `get_grade_quote` / expose `get_grade_schedule` that calls `qualityAdjustedPriceCents(quote, grade)` for the lot's current and post-drying grades, with `enablingTool: 'manage_storage'` and action `dry_batch`, so the agent can decide whether regrading pays.
2. Surface `mycotoxinRisk`/`wouldBeSample` in `buildObservation` and in the pre-sale `sell_spot` dry-run, so a forced downgrade is not a surprise.
3. Return a reconciled settlement ticket from both `sell_spot` and `settle_elevator` with the applied grade rate, so a dried-vs-wet counterfactual can be asserted in a regression test.

## Evidence

Source-verified: `crop-quality.ts:798-828,410,445`; `drying.ts:247,656`; `storage.ts:478,608`; `scripted.ts:565-577`; `market-sale-paths.ts:22-37,119,152-184,200-221`; `markets.ts:428-436,654-668`; `engine/markets.ts:419-484`; `logistics.ts:716-722,755-757,917-928,987`; `agronomy.ts:1410`. [[lat.md/crops#Crop quality and rotation memory]] [[lat.md/validity-evidence#Baselines]]
