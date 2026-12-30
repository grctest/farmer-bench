# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/plan-prompt/processing-07-flower-grading-line.md`. Method: static
source verification plus source-derived arithmetic. Evidence class
`source-verified` only — runtime behaviour was not re-probed.

Severity: **Critical** core-loop blocker / state corruption / harness crash / money
mint · **High** advertised capability dead, materially misleading, economically
exploitable or major compliance gap · **Medium** partial mechanic, hidden state or
material agent friction · **Low** localized schema/document/helper drift.

## Ranked findings

| Id | Severity | Finding | Fix (exact symbol) |
|---|---|---|---|
| FG-01 | Critical | There is no single value-added `flower_grading_line` at all: `PROCESSING_LINES` has `cheese/butter/canning/freezing/curing/bouquet/wreath/dried_flowers` and no `flower_grading_line` (zero occurrences of that id in `src/`). What exists is a post-harvest bench (`POSTHARVEST_LINES.flower_grading`), a separate `flower_cooler` structure and a separate `bouquet` line — there is no bounded line with grade → cool → pack stages, a bunch-denominated capacity or a per-batch cost. | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` — add a `flower_grading_line` profile (`label: 'Flower bunch grading / cooling / packing line'`, `capitalCents`, `capacityBunchesPerDay`, `stages: ['grade', 'cool', 'pack']`, `perBatchCostCents`, `labourMinutesPerBunch`, `energyCentsPerBunch`, `packagingCentsPerBunch`, `shelfLifeDays`, `inputProductId: 'flower'`, `inputAliases: ['cut_flowers','sunflower_flowers']`); teach `#buildProcessingLine` and `#processValueAddedBatch` (via `rawLotQuantityKg`/dedicated bunch capacity) to consume bunches and advance grade→cool→pack. |
| FG-02 | High | The `flower_grading` bench accepts a `cull` flower lot: `processHarvestLot` has no `UNSOUND_LOT_GRADES`/cull guard (unlike `processValueAddedBatch`, which refuses `cull`), so a cull bunch may be graded and is stamped with `profile.valuePremiumPct = 15` — it mints a 15% value premium and a `-GRADED` lot from condemned stock. | `src/farmbench/engine/postharvest.ts#processHarvestLot` — before the premium/value math, when `flowerLot` and `persistedFlowerSaleGrade(lot) === 'cull'`, return `{ ok: false, code: 'UNSOUND_LOT', data: { lotId, enablingTool: 'dispose_expired_finished_good' } }` (or route to `disposeRefusedLotForProcessing`); add a `trimLossPct: 0`/grade-preserving branch that refuses cull rather than pricing it upward. |
| FG-03 | High | The `flower_grading` bench is structurally loss-making: labour 12 min/kg × 30¢/min = 360¢/kg plus 2¢/kg energy = 362¢/kg; at `cut_flowers` net weight 0.8 lb/bunch (0.36287 kg) that is 131.4¢/bunch, while its only upside is a 15% value premium = 97.5¢/bunch at the 650¢ catalog base — a −33.9¢/bunch NAV loss. Sale price is grade-driven, not value-driven, so the bench adds no sale uplift. | `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES` (`flower_grading` profile) — lower `labourMinutesPerKg` (≤ 0.25) or raise `valuePremiumPct` above `(labourMinutesPerKg × 30 + energyCentsPerKg) × kgPerBunch / basePricePerBunch`; add a source assertion that `valuePremiumPct/100 × basePerBunch > (labourMinutesPerKg × 30 + energyCentsPerKg) × kgPerBunch`. |
| FG-04 | High | Two independent aging clocks act on the same graded flower lot: `advancePostharvestNight` expires it after a flat `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7` regardless of holding temperature (`gradedLotExpired` reads only the flat stamp), while `advanceStoredCropQuality` also runs the cooler-aware vase-life decay on the same lot (`storageQuality.handlingClass === 'ornamental'`). A working cooler therefore gives no shelf-life extension to a graded lot, and the two clocks can write down value twice. | `src/farmbench/engine/postharvest.ts#processHarvestLot` — stamp `gradedShelfLifeDays` from the cooler-resolved shelf life (`effectiveShelfLifeDays`/`advanceFlowerQuality` vase life) or exclude graded ornamental lots from `advanceStoredCropQuality`; make `advancePostharvestNight`/`gradedLotExpired` read the same persisted `shelfLifeDays` the cooler scales. |
| FG-05 | High | The grading bench gates no downstream sale. A raw flower lot stamped at harvest (`flowerHarvestGrade`) is already sellable at `florist_direct` (`accepted_grades: florist_a/b/c`) without ever passing through the bench; `sell_direct` accepts any grade-accepted flower lot and never requires a penultimate graded/packed lot. `availableToolsForState`/`buildObservation` have no bench requirement. | `src/farmbench/tools/registry/market-channels.ts#sell_direct` — for ornamental bunches, require a `-GRADED`/packed lineage (or a `gradedFlowerLotId`) before accepting the `florist_direct`/florist outlets; surface the gate in `src/farmbench/tools/registry.ts#availableToolsForState` (offer the bench/sale enabling tool) and `src/farmbench/engine/observe.ts#buildObservation`. |
| FG-06 | Medium | `processHarvestLot` has no idempotency key. A retried call (same `lotId`/line in a later round) consumes the remaining raw lot again, mints another `-GRADED` lot and re-charges labour + energy, compounding the 15% premium. | `src/farmbench/engine/postharvest.ts#processHarvestLot` — accept an optional `idempotencyKey`, persist `GradedLotState.idempotencyKey`, and return the existing graded lot on a repeat; thread the key through `process_harvest_lot` (`tools/registry/crop-animal-expansion.ts:109`). |
| FG-07 | Medium | No packing stage exists on the `flower_grading` bench (nor a `pack` action): packing/shaffing is only the boolean `packaged` flag on `process_value_added_batch`, which is a kg-based value-added line flag, not a bunch pack stage. Consequently "pack preserves grade" is not modelled for the flower line. | `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES` (`flower_grading` profile) — add `packagingCentsPerBunch`, `packedShelfLifeBonusDays`, and a `packed` flag threaded from `process_harvest_lot`; post packaging cost from source truth in `processHarvestLot` and reflect it in `gradedShelfLifeDays`. |
| FG-08 | Medium | Observation does not report the line's grade distribution or the next enabling tool for a flower grading line: `valueAddedObservation`/`get_value_added_status` expose batches, capacity and shelf life, and `flowerCooler` exposes holding conditions, but there is no grade-count histogram or `enablingTool` naming the bench before a florist sale. | `src/farmbench/engine/observe.ts#buildObservation` (via `valueAddedObservation` in `observe-alerts.ts:2619`) — add a per-grade count derived from persisted `persistedFlowerSaleGrade` and an `enablingTool: 'process_harvest_lot'` for ungraded bunches / `'sell_direct'` for graded packed bunches. |
| FG-09 | Medium | `processHarvestLot` for flowers records the source lot via `sourceLotId` but the output lot copies only `storageQuality`; it does not stamp the cut date or the stem-quality snapshot as explicit intake provenance, and a fully consumed source lot is deleted, so the only surviving provenance is the copied `storageQuality` + batch relation. | `src/farmbench/engine/postharvest.ts#processHarvestLot` — stamp `sourceCutAtYearIndex/Day` and `sourceStemQuality` (from `lot.storageQuality.flowerQuality`) onto the `-GRADED` lot, mirroring `ProcessingBatchState.sourceGrade`. |
| FG-10 | Low | `POSTHARVEST_LINES.flower_grading` advertises `grade: 'florist_a'`, but for flower lots `processHarvestLot` ignores `profile.grade` and copies the persisted lot grade (correct behaviour, misleading profile). | `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES` — label the flower bench's static grade as `grade: 'florist_a'` only when used as fallback, or document `gradeFromPersistedQuality: true` so readouts do not imply a free upgrade. |

## Regression scenarios

Every finding needs a positive and a negative source test. Suggested cases:

- **FG-01** — positive: `PROCESSING_LINES.flower_grading_line` exists; `buildProcessingLine(state,'flower_grading_line',clock)` posts capital, creates one structure, reports bunch capacity and stages `['grade','cool','pack']`. negative: an unknown kind still returns `UNKNOWN_PRODUCT`; a repeat build returns `ALREADY_INSTALLED`.
- **FG-02** — positive: a `cull` bunch passed to `processHarvestLot` on the flower bench returns `UNSOUND_LOT` with no new lot and no ledger entry. negative: a `florist_a` lot still grades and books its labour/energy.
- **FG-03** — positive: `(labourMinutesPerKg × 30 + energyCentsPerKg) × kgPerBunch < valuePremiumPct/100 × basePricePerBunch` at published constants. negative: butter-style negative margins fail the assertion rather than shipping.
- **FG-04** — positive: a graded flower lot held in a healthy 3.5 °C cooler has a longer `gradedShelfLifeDays` than an unheld one; a produced-only-once write-down never fires twice. negative: a held lot at 24 °C still expires on the short clock.
- **FG-05** — positive: an ungraded flower lot is refused at `florist_direct` (`UNACCEPTED_GRADE`/`GRADING_REQUIRED`) until `process_harvest_lot` has run; `sell_direct` then prices the graded grade. negative: a graded lot still settles at the grade-derived price.
- **FG-06** — positive: two identical `process_harvest_lot` calls with the same idempotency key return the same graded id and unchanged cash. negative: a different key mints a second graded lot.
- **FG-07** — positive: a packed flower lot costs `packagingCentsPerBunch` and carries the packed shelf-life bonus; a none-packed lot does not. negative: a caller `packed` string/price is ignored.
- **FG-08** — positive: `buildObservation` shows grade counts and the next enabling tool for an ungraded/flower line. negative: a farm with no flower lots does not invent the section.
- **FG-09** — positive: a graded flower lot carries its source cut date/stem quality; negative: a lot without source quality does not invent a grade.
- **FG-10** — positive: the profile readout marks the grade as persisted-quality-driven; negative: it does not claim the bench upgrades to `florist_a`.

## Resolved in current source (not re-reported)

- Cull bunches are barred from premium florist outlets and no caller price argument is admitted
  (`src/farmbench/tools/registry/market-channels.ts#persistedFlowerSaleGrade`,
  `#directSaleEffectiveGrade`; `input-schema-fallbacks.ts` filters
  `REJECTED_PRICE_ARG_KEYS`).
- Cooler capital is the single exported `FLOWER_COOLER_CAPITAL_CENTS` authority in
  `infrastructure-assets.ts`; `VALUE_ADDED_PENDING_EXPIRY_DAYS` exposes pending `hold_flowers`
  spoilage on the alert path.
- FG-03/FG-04 (prior numbering): `processValueAddedBatch` refuses expired graded lots
  (`EXPIRED_PRODUCT`) and both benches charge labour at the published per-minute rate
  without a `/ 60`.
- `advanceProcessingNight` is called from `labor-system.ts:565` on every Night.

## Scope

Audited scope: the flower grading/packing line and the material it depends on (cut-flower
lots, the flower cooler, the cutting crew, florist buyer outlets, power/packaging).
Grain mills, cheese/butter/canning/freezing/curing, livestock, bees, orchard, greenhouse,
employee management and the farmer's home life are out of scope.

