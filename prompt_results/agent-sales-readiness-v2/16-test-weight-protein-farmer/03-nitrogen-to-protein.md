# Stage 3 - Nitrogen to protein: does `barleyProteinPctFromNitrogen` land on the harvested lot?

## What the loop needs

The N program should convert to a protein number, that number should be stored on the lot that is sold, and it should be the same number grading and settlement read.

## Source trace

`src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen` (lines 132-150): `protein = 9.5 + (supply + rate x timingUplift - 60) x 0.022`, clamped 7-16, where timing uplift is 1.6 top-dress, 1.2 side-dress, 1 otherwise.

Live callers:

1. `src/farmbench/engine/crop-operations.ts:659` - on each nitrogen pass, stores `field.proteinInputs.proteinPct` (engine-derived from the persisted N program).
2. `src/farmbench/engine/crop-completion-harvest.ts:764` - fallback when `field.proteinInputs.proteinPct` is absent; the result becomes `maltingProteinPct`.
3. `src/farmbench/tools/registry/observability.ts:749` and `:2167` - field projection and `get_malting_n_guidance` (read-only).

Storage on the sold lot: `harvestReport.proteinPct` is written at `crop-completion-harvest.ts:1382` and `:1467`, and `readGrainLotQuality` (`harvest.ts:997-1007`) exposes it as `proteinPct`. `src/farmbench/engine/market-sale-paths.ts#lotQualityPricingInputs` reads `lot.proteinPct ?? lot.harvestReport?.proteinPct` into settlement.

## What works

- The number is not dead: it is persisted on the field seam, carried into the lot's harvest report, read by the sale price path and by observation.
- The response surface is a single published formula shared by guidance, harvest and field status.

## What is broken or missing

- The guidance tool lets the caller supply soil N (`observability.ts:2160-2165`), so the "band that hits the spec" can be steered arbitrarily in a read-out (F-16-03). It cannot mint cash but can mislead the N decision.
- The harvest fallback's input differs from the stored value (Stage 2).

## Fix

Ignore caller soil N when a field is named, and store the effective N once so the fallback is never a second formula.
