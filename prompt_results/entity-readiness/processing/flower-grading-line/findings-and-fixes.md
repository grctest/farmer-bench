# Findings and fixes — flower grading line

Evidence frame: seed `3`, `standard` ruleset, `standard` opening, 365-day horizon (recorded, **not executed**). All current findings are **source-verified**; no runtime probe, no tests. Severity: Critical = core-loop blocker/state/money; High = advertised capability dead or materially misleading; Medium = partial mechanic / hidden state / friction; Low = localized drift.

## FG-01 — Critical — The intended `flower_grading_line` does not exist

- **Where:** `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (`:56-196`) has no `flower_grading_line`; no `stages` field on `ProcessingLineState` (`:553-558`); capacity is `capacityKgPerDay`, not bunches. `grep flower_grading_line src/` → no matches. The only florist bench is `POSTHARVEST_LINES.flower_grading` (`src/farmbench/engine/postharvest.ts:91-101`), a kg/day postharvest bench with no cool/pack stages.
- **Why:** the prompt's defining entity — one value-added line with grade → cool → pack (+ optional bouquet), bunch capacity and per-batch cost — is absent. This is a core-loop blocker and the prompt explicitly mandates a Critical finding with an exact fix here.
- **Exact fix:** add `flower_grading_line` to `PROCESSING_LINES` with `label: 'Flower bunch grading / cooling / packing line'`, `stages: ['grade','cool','pack']` plus optional `bouquet`, `capacityBunchesPerDay`, `costCentsPerBatch`, `inputProductId: 'flower'`, `inputAliases: ['cut_flowers','sunflower_flowers']`, a source-derived register price per grade, and extend `buildProcessingLine` (`:739-813`) to persist `stages`/`capacityBunches` and to bind bunch capacity on the NAV structure. Ensure `processValueAddedBatch` (`:887`) dispatches grade/cool/pack stages from persisted holding state instead of the single `packaged` boolean.
- **Positive regression:** build the line, deposit a fresh bunch lot within capacity, and observe one persisted batch carrying a grade plus cool and pack stamps and a per-batch cost posting.
- **Negative regression:** build with insufficient cash or a non-flower lot is refused (`INSUFFICIENT_FUNDS` / `UNKNOWN_PRODUCT`) and no line/batch/ledger row is minted.

## FG-02 — High — Grading bench copies the persisted grade and accepts cull with a premium

- **Where:** `src/farmbench/engine/postharvest.ts#processHarvestLot` (`:639-651`) sets `grade: flowerLot ? (lot.grade ?? lot.storageQuality?.flowerQuality?.grade ?? 'florist_c') : postharvestProduceGrade(...)`; `isFlowerLot` (`flower-contract.ts:74-82`) checks only crop id/handling class, so a `cull` lot passes `flower_grading` (`:549-552`) and receives the 15% value premium (`:617-626`, booked `:684-697`).
- **Why:** the advertised grading step never derives a grade from persisted stem/bunch quality; it copies an existing label and applies a premium even to cull. Materially misleading and an economic exploit path at the bench (the value-added tool layer does divert cull to disposal, but the bench does not).
- **Exact fix:** add `gradeFlowerBunchAtLine(lot: InventoryLotState, profile)` in `postharvest.ts` that reads `lot.storageQuality.flowerQuality` (`stemLengthCm`, `bloomCount`, `damagePct`, `turgorPct`, `remainingVaseLifeDays`) and returns a deterministic `florist_a|florist_b|florist_c|cull` using the `FLOWER_GRADES` order; reject `cull` with `NO_PREMIUM_FOR_CULL` before any mutation (or route to `disposeFlowerLot` as the value-added tool already does). Replace the copy at `:649-651` with this helper and gate `premiumCents` on grade !== cull.
- **Positive regression:** a florist_a bunch graded on the line keeps a/b/c grade and earns the published premium; a warm/decayed bunch grades lower.
- **Negative regression:** a cull bunch is refused or disposed with no premium and no graded lot minted; a caller `grade` alias cannot change the result.

## FG-05 — High — The line/bench gates no downstream florist sale

- **Where:** `src/farmbench/tools/registry.ts#availableToolsForState` (`:1054-1088`) exposes `sell_product` for processed inventory, but florist `sell_direct`/`florist_direct` (`src/farmbench/tools/registry/market-channels.ts:641-682`) accepts raw cut-flower bunches carrying a persisted florist grade with **no** requirement that they passed a grading/cooling/packing line.
- **Why:** a line that can be built but never gates a sale is explicitly a High finding in the prompt (stage 9). The agent can bypass the entire line and sell raw bunches at premium grades.
- **Exact fix:** in `availableToolsForState`, add a predicate for premium flower outlets (e.g. hide/limit `florist_direct` raw-bunch settlement unless `state.extendedSystems?.valueAdded?.batches` has a graded/packed flower batch for the lot, with an `enablingTool: 'process_value_added_batch'` hint); in `buildObservation` (`src/farmbench/engine/observe.ts`) surface the required chain. Keep `flower_cull` as the cull-only outlet.
- **Positive regression:** after grading/cooling/packing, the sale tool is available and prices the graded lot.
- **Negative regression:** a raw bunch with no graded/packed batch is refused at the premium florist outlet with a named enabling tool and no cash movement.

## FG-03 — Medium — Bouquet is a separate line, not an option of grading

- **Where:** `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES.bouquet` (`:157-169`) and `processValueAddedBatch` (`:887-1189`); the grading bench `postharvest.ts:500-732` has no bouquet step.
- **Why:** the prompt's optional bouquet assembly is advertised, and it is wired as a standalone value-added line, but not as an option of the grading line; it needs a second build and a second kg batch.
- **Exact fix:** add a `bouquet` flag to the `flower_grading_line` batch that consumes graded bunches plus packaging (reusing `PACKAGING_COST_CENTS_PER_KG` and `finishedGoodPriceCentsPerKg('processed_bouquet')`), or publish the documented two-line chain with enabling tools in `get_value_added_status` (`tools/registry/value-added-processing.ts:177-305`).
- **Positive regression:** one grading batch with `bouquet: true` consumes graded bunches and produces a distinct `processed_bouquet` lot with its own price.
- **Negative regression:** `bouquet` with no graded input bunches is refused (`NO_PROVENANCE`/`INSUFFICIENT_INVENTORY`) with no finished good minted.

## FG-04 — Medium — Value premium recognised as income at processing, not sale

- **Where:** `src/farmbench/engine/postharvest.ts#processHarvestLot` (`:616-626, 684-697`) credits `other_income` with `premiumCents` at grading time; spoilage write-down (`advancePostharvestNight`, `:739-794`) reverses only the 60% `SHELF_LIFE_SPOILAGE_SHARE`.
- **Why:** revenue is booked before any sale, so cash/NAV and income timing are materially misleading and the income can exceed what the grade actually realises at the outlet.
- **Exact fix:** capitalise the premium into `gradedLot.valueCents` only (no `other_income` leg at grading) and recognise it at sale in the `settledLotPriceCents`/`sellSpotLot` posting; adjust `advancePostharvestNight`'s write-down to reverse the full unrecognised premium on spoilage.
- **Positive regression:** income is zero after grading and appears only when the graded lot sells at its grade-adjusted price.
- **Negative regression:** a spoiled graded lot reverses the full premium with a balanced `losses`/`inventory` posting and no residual `other_income`.

## FG-06 — Medium — Observation omits grade counts and line holding conditions

- **Where:** `src/farmbench/engine/observe-alerts.ts#valueAddedObservation` (`:2304-2437`) publishes capacity, batches, `outputGrade`, shelf life and price, but no per-grade flower counts and no holding temperature/RH for the line; `buildObservation` (`observe.ts:4664-4668`) only includes the seam when present.
- **Why:** an agent cannot see grade distribution or whether the line preserved the cold chain from the observation it is given — hidden state / material friction for this line.
- **Exact fix:** extend `valueAddedObservation` with `gradeCountsByFloristGrade` (a/b/c/cull from lot `grade` or `storageQuality.flowerQuality.grade`) and `holdingTemperatureC` / `holdingRhPct` / `coolPackState` from the batch, plus a line-specific `nextEnablingTool`; surface them through `buildObservation`'s `valueAdded` slice.
- **Positive regression:** after grading, the observation shows one florist_a, two florist_b, one cull and the cooler setpoints.
- **Negative regression:** a warm/packed-less batch shows missing/failed cool-pack state and names `hold_flowers` or `process_value_added_batch` as the next tool.

## FG-07 — Low — Ambiguous `UNKNOWN_ID` on line vs lot

- **Where:** `src/farmbench/engine/postharvest.ts#processHarvestLot` (`:509-515`) and `value-added-processing.ts#processValueAddedBatch` (`:896, 899`) both return `UNKNOWN_ID` for a missing line and a missing lot.
- **Why:** recovery requires guessing which id to correct; localized but agent-friction.
- **Exact fix:** return `UNKNOWN_LINE` when the line lookup fails and `UNKNOWN_LOT` when the lot lookup fails in both handlers, carrying the offending id in `data` and registering the codes in `tools/tool-codes.ts#DOMAIN_REJECTION_CODES`.
- **Positive regression:** a bad lot id returns `UNKNOWN_LOT` naming the lot.
- **Negative regression:** a bad line id returns `UNKNOWN_LINE` naming the line; neither mutates state.

## Resolved since prior audit (do not re-report as open)

1. Cull barred from premium florist outlets and no caller price argument on florist paths — `market-channels.ts#directSaleEffectiveGrade`/`finishedGoodSaleGrade`, `flower-quality.ts#persistedFlowerSaleGrade`, `IGNORED_SALE_PRICE_ARGS`.
2. Cooler capital single authority `infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`; pending `hold_flowers` spoilage on alert path via `observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`.
3. `processValueAddedBatch` refuses expired graded lots (`EXPIRED_PRODUCT`) and both benches charge labour at published per-minute rates (no `/ 60`).
4. `sell_product` prices finished goods from engine register + grade haircut, with caller price keys echoed (`markets.ts:195-207, 944-946`); night decay rewrites `lot.grade` so decay reaches sale price.

The historical report previously in this folder (F-01…F-05) is superseded: F-01/F-02/F-03 are re-derived above as FG-01/FG-03; F-04 is FG-04; F-05 is FG-07. Its "cooling/packing separate" and "gates no sale" observations are now FG-05/FG-06.
