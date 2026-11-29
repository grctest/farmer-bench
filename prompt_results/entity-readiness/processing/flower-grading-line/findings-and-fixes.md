# Findings and fixes — flower grading line (re-run against current source)

Severity-ranked; **source-verified** unless labeled. Frame: seed 7, `standard`, default opening, 365-day horizon; no runtime success claimed.

## FG-02 — Cooling/packing not bound to the grading line [Medium]

- **Evidence**: `tools/registry/storage.ts#holdFlowers:1039-1134` (exposed via `hold_flowers`) stamps catalog-safe `holdingTempC`/`holdingRhPct` and ignores caller temp/RH/grade/price; `engine/crop-quality.ts:1019-1079` decays from persisted conditions via `advanceFlowerQuality`. But `engine/postharvest.ts#processHarvestLot:398-563` never calls `holdFlowers`: it copies the raw lot's `storageQuality` (`:498-500`) without stamping holding conditions on the graded lot. An agent that grades and immediately sells can bypass the advertised cool/pack step; quality preservation is reachable only as a separate tool call.
- **Exact fix**: in `engine/postharvest.ts#processHarvestLot`, when `line.kind === 'flower_grading'`, stamp `storageQuality.holdingTempC`/`holdingRhPct` from the ornamental cooler profile (same derivation as `holdFlowers`) on the graded lot, and return `enablingTool: 'hold_flowers'` when no cooler is available.
- **Positive regression**: a freshly graded and cooled lot holds its florist grade across nights while a warm lot downgrades.
- **Negative regression**: a non-flower lot on the grading line is rejected `NON_ORNAMENTAL_LOT` with no holding stamp.

## FG-03 — Prompt id/authority drift [Low]

- **Evidence**: intended id `flower_grading_line` in `PROCESSING_LINES` does not exist; current source uses `POSTHARVEST_LINES.flower_grading` (`postharvest.ts:82-92`) with `build_postharvest_line`, while `bouquet` is a `PROCESSING_LINES` line (`value-added-processing.ts:146-158`).
- **Impact**: an agent following the prompt's symbol list will not find the line at the named location; the capability itself is present.
- **Exact fix**: documentation-only — restate the id and owning registry in the prompt/doc.
- **Positive regression**: `build_postharvest_line {lineKind:'flower_grading'}` creates a priced, NAV-bearing line.
- **Negative regression**: `build_processing_line {kind:'flower_grading'}` returns `UNKNOWN_PRODUCT` (correct, distinct authority).

## FG-04 — Packaged shelf-life/packaging helper has no live caller [Medium]

- **Evidence**: current source adds `processValueAddedBatch(state, lineId, lotId, clock, packaged = false)` with `PACKAGED_SHELF_LIFE_BONUS_DAYS = 7` and `PACKAGING_COST_CENTS_PER_KG = 3` (`engine/value-added-processing.ts:284-285,590,674-677,726-732,730-732`). The only production caller (`tools/registry/value-added-processing.ts:50-59`) passes four arguments, so `packaged` is always false; no test or tool passes true. A helper/state field without a live caller is not an implemented loop.
- **Impact**: the optional packing step that preserves shelf life and posts packaging cost is advertised in engine state but unreachable by an agent — exactly the "packing preserves quality rather than degrading it for free" constraint the prompt audits.
- **Exact fix**: expose `packaged: boolean` in the `process_value_added_batch` tool input schema and forward it to `processValueAddedBatch` (`tools/registry/value-added-processing.ts:54-59`), or remove the dead parameter.
- **Positive regression**: a packaged bouquet posts `packagingCostCents` and books a 7-day-longer shelf life.
- **Negative regression**: an unpackaged caller label cannot obtain the bonus or the charge implicitly.

## FG-01 — Cull bunches sellable at a florist outlet [RESOLVED — not counted]

- **Prior claim**: "`GRADE_DISCOUNTS` cull 0.65 only discounts; no sale handler rejects cull." Does **not reproduce** in current source.
- **Current source**: `sell_direct` rejects a cull at a non-cull channel via `CULL_GRADE` / `channelAcceptsGrade` (`engine/direct-channels.ts:54-80`; `market-channels.ts:536-551,560-588`); `florist_direct` accepts only florist_a/b/c and `flower_cull` is a dedicated disposal channel (`catalog/data/markets/markets.json:91-120`); specialty florist programmes filter out cull (`markets-specialty.ts:1151-1173`). The 0.65 haircut applies only at the dedicated cull outlet. Retained as `historical` only.

## Now-fixed (prompt premise stale)

Line exists; florist a/b/c/cull grades exist; no caller price argument at outlets; bouquet line wired; nightly decay via `advanceFlowerQuality`; cooling via `hold_flowers`; cull barred from premium florist outlets.

## Non-findings / verified-correct boundaries

`GRADE_DISCOUNTS` covers the whole emitted ladder; `settledLotPriceCents` caps cash at the graded quote; `postLedgerEntry` posts labour/energy from published rates; structures count once in NAV. No dispatcher was run; runtime success is not claimed.
