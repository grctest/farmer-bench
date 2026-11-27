# Stage 3 — Nitrogen to protein

Check: Trace `barleyProteinPctFromNitrogen`; does the computed protein land on the harvested lot?

## What works

Yes. `barleyProteinPctFromNitrogen` (`src/farmbench/engine/crop-nutrients.ts:127-145`) computes 7-16% protein from N rate, timing uplift and soil supply. `crop-completion.ts:1802-1815` calls it when `field.proteinInputs` exists; protein is stored on the lot and harvest report (`:2272-2274`) and read back by `readGrainLotQuality` (`harvest.ts:673-678`). A second live caller is `crop-operations.ts:345`.

## What is broken or missing for an AI agent

If `field.proteinInputs` is absent, `maltingFactor` silently becomes 0.7 and grade `feed` (`crop-completion.ts:1824-1827`), so a malting-intent plot without a protein spec is downgraded without an explicit rejection code.

## How to fix

Emit a `PROTEIN_SPEC_MISSING` notice and require the spec for malting-designated crop plans rather than silently falling back.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
