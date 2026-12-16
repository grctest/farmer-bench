# Stage 4 - Published price

- Status: **works**, with a Low provenance gap.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `value-added-processing.ts#finishedGoodPriceCentsPerKg` (206), callers `src/farmbench/tools/registry/markets.ts:172`, `:917`, `src/farmbench/tools/registry/market-channels.ts:515`, `src/farmbench/engine/observe-alerts.ts:2375`, `src/farmbench/engine/observe-views.ts:1269`.

## What works

`finishedGoodPriceCentsPerKg('processed_bouquet')` resolves the line's `salePriceCentsPerKg`; it has live callers in the sale tool (`sellFinishedGoodLot`, `markets.ts:172`), the direct channel (`market-channels.ts:515`) and the observation. The sale settles from that register price (with the grade adjustment), not from a caller mark.

## What is broken

The register is a code literal in `PROCESSING_LINES`; the catalog has no `processed_*` rows, so the price has no catalog provenance and no calibration band. It is the only price authority, but it is provisional by its own comment.

## Fix

Add finished-good product rows (or a provisional-register entry) so the register price is tracked like other provisional constants.
