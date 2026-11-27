# Stage 4 — Grade formation

Check: Check `harvestGrade`; does it consume test weight and protein instead of ignoring them?

## What works

`harvestGrade` (`src/farmbench/engine/harvest.ts:172-190`) consumes moisture and test weight only: high moisture, then light test weight (<54 lb/bu), then US No. 1 (>=58) or US No. 2. Test weight is persisted on the lot (`crop-completion.ts:2229`, `:2179-2180`) and used for grade bands at `:2239-2243`. [[lat.md/crops#Crop quality and rotation memory]]

## What is broken or missing for an AI agent

Protein is **not** an argument to `harvestGrade`. It affects the lot through `maltingBarleyQuality` -> `maltingGrade` (`crop-completion.ts:1816-1823,2233`). A test that calls `harvestGrade` with two protein values and expects different grades would fail; the hidden seam is the malting override.

## How to fix

Rename the doc claim to "test weight drives the base band; protein drives the malting override" and cite both symbols.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
