# Stage 6 - Digestate

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/diversified-enterprises.ts#applyDigestate` (1494-1590), `DIGESTATE_PRODUCT_ID` (290), `src/farmbench/engine/state/storage-state.ts#consumeInventoryQuantity`.

## What works

- `apply_digestate` requires an installed digester and a real field, refuses an energy site, and dedupes same-day application (`ALREADY_APPLIED`).
- It requires a digestate inventory lot (`NO_DIGESTATE_INPUT` with `enablingTool: 'settle_biogas_revenue'`), consumes up to field acres in kg through `consumeInventoryQuantity`, posts the consumed value from `inventory` to `fertilizer`, and raises field nitrogen by `max(1, round(appliedKg × 0.075))` kg/ha.
- So digestate changes soil nutrient state and the inventory debit is real.

## What is broken

The N conversion (0.075 kg N per kg digestate) is a code literal, not catalog/provisional-tagged; and the application is capped at one per field per day.

## Fix

Move the N content into the manure/digestate profile with provenance tags.
