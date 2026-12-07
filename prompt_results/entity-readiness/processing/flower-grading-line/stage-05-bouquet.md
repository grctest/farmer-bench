# Stage 5 - The bouquet value-added option

Bouquet assembly exists as its own `PROCESSING_LINES.bouquet` line with a source-derived price, but it is not an optional step of the grading line and consumes raw flower lots, not graded bunches.

## Evidence matrix

| Gate | Symbol | Evidence | Result |
|---|---|---|---|
| Profile | `PROCESSING_LINES.bouquet` | `src/farmbench/engine/value-added-processing.ts:157-169` | Pass |
| Reachable | `build_processing_line`/`process_value_added_batch` | `tools/registry/value-added-processing.ts:74-150` | Pass |
| Price | `finishedGoodPriceCentsPerKg` | `value-added-processing.ts:206-214` | Pass |
| No free mint | consumes a raw lot | `value-added-processing.ts:630-779` | Pass |
| From graded bunches | none | `value-added-processing.ts:157-169` | Fail |

## Trace

- Bouquet profile: capital 1.8M c, 160 kg/day, yield 0.92, shelf life 10, price 4,200 c/kg, input aliases `cut_flowers`/`sunflower_flowers` (`value-added-processing.ts:157-169`).
- The batch consumes a raw flower lot and mints `processed_bouquet`; a caller cannot mint a bouquet without an input lot (`value-added-processing.ts:630-779`).

## Findings

- **FG-D (Medium):** bouquet assembly is a separate line fed by raw flower lots, not an optional value-added step that consumes graded bunches from the grading line.

## Verdict

Partially functional: wired and priced, but not integrated with grading.
