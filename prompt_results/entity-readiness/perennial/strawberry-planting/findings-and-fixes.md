# Findings and fixes - Strawberry planting (`strawberry`)

Persona/frame (analytical, not a runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening, horizon **365 days / 1 crop year** (a second year is assessed by source arithmetic only). Runtime **not re-probed**: no dispatcher probe, `bun test`, check chain or live model provider was run. Evidence labels: **source-verified** = direct read of current `src/`; **committed-artifact** = dated `lat.md/`/`CHANGELOG.md` claim, not proof of today's behaviour; **not re-probed** = runtime status. A helper, constant, state field or notice with no live caller is **not** an implemented loop.

Severity scale: Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

## ST-01 - High - Provisional yield/price is a marker only, with no settlement haircut

**Evidence (source-verified).** `FAST_BEARING_PERENNIAL_PROVISIONAL` (`perennial-blocks.ts:129-136`) tags strawberry, and `harvestBlock` marks the lot `provisional`/`provisionalConstantId` (`:514-527`), but `valueCents` uses the full 14,000 lb/ac x 110¢/lb band (`:493-512`). The tag is echoed by `sellPerennialFruitLot` (`:637-642`) and `get_perennial_profiles` (`tools/registry/perennial-blocks.ts:476-478`) yet changes no cash.

**Evidence (committed-artifact).** The register entry now lives at `catalog/source-register.ts:1349` (the former `catalog/provisional.ts` reference in older packs is stale) and states the band is a plan estimate pending a sourced variety trial.

**Exact fix.** Apply an explicit provisional discount or calibration gate in `harvestBlock` (`perennial-blocks.ts:510-512`) and expose it in `sellPerennialFruitLot` data (`:637-642`); keep the constant id aligned with `catalog/source-register.ts:1349`.

**Positive regression.** A calibrated variety-trial source row exists and the lot settles at the calibrated band.

**Negative regression.** Before calibration a provisional lot cannot be reported as verified economics; the tag survives into the sale result.

## ST-02 - Medium - Disclosed unit price and booked revenue can disagree

**Evidence (source-verified).** `sellPerennialFruitLot` computes a rounded unit price (`:590`) but posts `lot.valueCents` (`:598`). For strawberry lots with non-divisible book value the disclosed price times quantity differs from cash; the single posting itself remains correct.

**Exact fix.** Derive revenue from `priceCentsPerUnit * lot.quantity` in `sellPerennialFruitLot` (`perennial-blocks.ts:590-598`).

**Positive regression.** Exact division: disclosed price x quantity == posted cash.

**Negative regression.** Non-exact division: regression asserts disclosed and posted figures agree.

## ST-03 - Medium - Duplicate harvest rejection code collapsed at the tool boundary

**Evidence (source-verified).** `harvestBlock` `DUPLICATE_LOT` (`:485-488`) is remapped to `PRECONDITION_FAILED` in the handler (`tools/registry/perennial-blocks.ts:339-351`).

**Exact fix.** Preserve `DUPLICATE_LOT` in `harvest_perennial_block` (`tools/registry/perennial-blocks.ts:339-351`).

**Positive regression.** Second same-year harvest returns `DUPLICATE_LOT` and mints no new lot.

**Negative regression.** Alias variants cannot bypass the same-year dedupe.

## ST-04 - Medium - Thinning alert never escalates to high severity

**Evidence (source-verified).** `perennialBlockAlerts` caps thinning severity at `medium` even when more than 30 days late (`:871`), unlike pruning (`:856`). For strawberry that means a block past day 150 by 30+ days is only `medium`.

**Exact fix.** Align the thinning branch in `perennialBlockAlerts` (`perennial-blocks.ts:863-876`) with the prune rule.

**Positive regression.** Day 180 with `lastThinYearIndex` unset emits a `high` `perennial:thin` alert.

**Negative regression.** Inside the window (day 120) emits `low`/`medium` with `enablingTool = thin_perennial_fruit`.

## ST-05 - Low - Stale 'age-based salvage' phrase remains in the design note

**Evidence (source-verified).** `removeBlock` has no age term (`:668`) and the tool description says "no age adjustment" (`tools/registry/perennial-blocks.ts:422`).

**Evidence (committed-artifact).** `lat.md/plan-prompts.md:43` still frames the age-based claim as a live flag.

**Exact fix.** Update `lat.md/plan-prompts.md:43` to the current structure-resale basis.

**Positive regression.** Docs describe wear-based salvage only.

**Negative regression.** Source contains no age expression in salvage computation.

## Previously flagged items now fixed (do not re-report as open gaps)

These are **committed-artifact** dated claims cross-checked against current source; they are listed so the re-audit does not re-litigate resolved work.

- **ST-F1** Advisory `record_block_yield` score is now validated to a finite 0-1 value at the tool boundary (`tools/registry/perennial-blocks.ts:387-398`, commit `d65e9624`, Nov 28) - **source-verified**, recent fix.
- **ST-F2** The "age-based salvage" tool-description claim is corrected to "no age adjustment" (`tools/registry/perennial-blocks.ts:422`) and `removeBlock:668` credits structure resale - **source-verified**; the stale note survives only in `lat.md/plan-prompts.md:43`.
- **ST-F3** The provisional tag is now carried from harvest through the sale result (`perennial-blocks.ts:514-527`, `:637-642`) and published in `get_perennial_profiles` (`tools/registry/perennial-blocks.ts:476-478`) - **source-verified**; only the missing economic haircut remains open.
