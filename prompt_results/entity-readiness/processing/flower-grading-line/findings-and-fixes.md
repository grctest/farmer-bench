# Findings and fixes — `flower_grading_line`

Severity-ranked. All claims are **source-verified** against current `src/farmbench`. Source-only audit: no `bun test`, full check chain, dispatcher probe or live provider. Frame: seed 7, `standard`, default opening with no flower line, 365-day horizon; no runtime success claimed.

## FGR-01 — `flower_grading_line` is absent from the processing catalog [Critical]

- **Evidence**: `engine/value-added-processing.ts#PROCESSING_LINES` (lines 44–185) contains cheese, butter, canning, freezing, curing, bouquet, wreath and dried_flowers; no `flower_grading_line`. `#buildProcessingLine:508` returns `UNKNOWN_PRODUCT` for any other kind, and the tool handler (`tools/registry/value-added-processing.ts:31–37`) validates against `isProcessingLineId`.
- **Impact**: the named line cannot be built, run, observed or settled. This is a core-loop blocker for the audited entity.
- **Exact fix**: add a `flower_grading_line` row to `PROCESSING_LINES` with capital, `capacityBunchesPerDay`, `stages:['grade','cool','pack','bouquet']`, `packagingCentsPerKg` and a register price; `#buildProcessingLine` will then charge capital and create the NAV structure without further change.
- **Positive regression**: `build_processing_line kind=flower_grading_line` returns OK with one structure and a status row.
- **Negative regression**: an unknown id still returns `UNKNOWN_PRODUCT` and posts nothing.

## FGR-02 — No grade → cool → pack stage machine or bunch capacity [Critical]

- **Evidence**: neither profile table declares stages; `PROCESSING_LINES.bouquet` uses `capacityKgPerDay=160` and `POSTHARVEST_LINES.flower_grading` uses `capacityKgPerDay=300` with fixed `grade:'florist_a'` (`engine/postharvest.ts:81–91`). No public tool sets holding temperature/RH or records a pack step.
- **Impact**: quality preservation through cooling/packing, the defining constraint of the prompt, is not simulated at any line.
- **Exact fix**: add stage fields and handlers in `engine/value-added-processing.ts#processValueAddedBatch` that persist `holdingTemperatureC`, `holdingRhPct`, `packed` on the batch and call `engine/flower-quality.ts#advanceFlowerQuality` with those values; expose actions in `tools/registry/value-added-processing.ts#valueAddedToolEntries`.
- **Positive regression**: a cool/packed batch holds grade and vase life; a warm batch downgrades.
- **Negative regression**: packing cannot upgrade a `cull` to `florist_a`.

## FGR-03 — Bouquet is wired but grade-blind and lacks a grade-dependent price [High]

- **Evidence**: `PROCESSING_LINES.bouquet` is live (`value-added-processing.ts:146–158`) and accepts `cut_flowers`/`sunflower_flowers`, but `processValueAddedBatch` has no graded-input requirement (`value-added-processing.ts:610–619`) and finished-good sales call `settledLotPriceCents` **without** `grade` (`market-channels.ts:933–944`). `GRADE_DISCOUNTS` already defines a=0/b=0.08/c=0.22/cull=0.65 (`grade-discounts.ts:61–64`).
- **Impact**: a cull bunch can become a bouquet selling at the same register price as a premium bouquet; the advertised florist ladder does not reach revenue. Caller prices are still ignored.
- **Exact fix**: require `isFlowerGrade(source.grade) && source.grade !== 'cull'` for bouquet input in `engine/value-added-processing.ts#processValueAddedBatch`; pass `lot.grade` to `settledLotPriceCents` at all finished-good sale sites (`market-channels.ts:933`, `markets.ts:592`, `logistics.ts:1627`).
- **Positive regression**: grade a settles strictly above b and c; cull is rejected.
- **Negative regression**: a caller `grade` or `priceCents` argument is echoed as ignored and cannot change cash.

## FGR-04 — Cull lots are not blocked from premium sale outlets [High]

- **Evidence**: `GRADE_DISCOUNTS.cull = 0.65` only lowers a graded-lot quote (`grade-discounts.ts:64`, `market-sale-paths.ts:140–166`); `sell_direct`/`sell_product` have no `CULL_NOT_SALEABLE` code for processed flower lots.
- **Impact**: the "cull unsellable as a premium grade" constraint is only an economic haircut, not a gate.
- **Exact fix**: add a `cull` block in `engine/market-sale-paths.ts#bushelOnlyLotBlock`-style gate used by `sell_direct`/`sell_product`, returning `CULL_NOT_SALEABLE` with the next enabling tool.
- **Positive regression**: a florist_a lot sells; a cull lot is refused without cash or inventory change.
- **Negative regression**: a relabelled cull still fails because the gate reads persisted grade.

## FGR-05 — Six-line cap cannot host the eight published profiles [Medium]

- **Evidence**: `MAX_PROCESSING_LINES = 6` (`value-added-processing.ts:277`) versus eight `PROCESSING_LINES` rows; `buildProcessingLine` returns `RECORD_CAP_EXCEEDED` on the seventh build.
- **Impact**: an agent cannot own all advertised lines in one season, including a future flower line, without an undocumented choice.
- **Exact fix**: raise `MAX_PROCESSING_LINES` to the profile count or introduce a flower-line-specific cap consistent with `MAX_POSTHARVEST_LINES = 8`.
- **Positive regression**: all advertised lines can be built in one season without a cap rejection.
- **Negative regression**: a seventh duplicate still returns `ALREADY_INSTALLED`/`RECORD_CAP_EXCEEDED` as appropriate.

## Corrected (stale-prompt) observations — Low

- Florist grades **do** exist (`grade-discounts.ts:61–64`, `flower-quality.ts#flowerHarvestGrade`) with live harvest/night callers (`crop-quality.ts:761/1040`); the prompt's "no florist grades" statement is **historical/committed-artifact**, not current source.
- A bouquet line **is** wired (`PROCESSING_LINES.bouquet`); it is not the named `flower_grading_line`, which remains absent.
- `POSTHARVEST_LINES.flower_grading` exists but is kg-based; no bunch capacity or cool/pack stages (FGR-02).
