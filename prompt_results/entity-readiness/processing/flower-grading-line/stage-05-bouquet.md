# Stage 5 - The bouquet value-added option

**Prompt claim.** Verify an optional bouquet assembly step consumes graded bunches plus packaging, adds its own labour/cost and produces a distinct value-added finished good with its own price, and that it is reachable through an exact tool schema rather than a notice. Confirm a caller cannot mint a bouquet free of input bunches, and that `finishedGoodPriceCentsPerKg`-equivalent pricing for the bouquet is source-derived. If bouquet assembly is advertised but unwired, record a High finding.

**Stage verdict: Present as a sibling value-added line (not an option of the grading line).**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Bouquet line is published | `value-added-processing.ts#PROCESSING_LINES.bouquet` (`:158-170`): 1,800,000c, 160 kg/day, 40 min/kg, 60c/kg energy, 0.92 yield, 10-day shelf life, 4,200c/kg, input aliases `cut_flowers`/`sunflower_flowers` | source-verified | PASS |
| Reachable by an exact tool schema | `build_processing_line` 144.2 and `process_value_added_batch` 145.2 (`tools/registry/value-added-processing.ts:85-166`) | source-verified | PASS |
| Consumes real bunches | `rawLotQuantityKg` converts bunch lots through `flowerBunchesToPounds`/`LB_PER_KG` (`:264-286`); inventory consumed (`:879-883`) | source-verified | PASS |
| Cannot mint a bouquet free of input | requires an owned line, an existing positive raw lot and positive provenance (`:731-737`, `:865-867`) | source-verified | PASS |
| Adds its own labour and cost | labour 40 min/kg at 25c/min, energy 60c/kg, posted to the ledger (`:847-857`, `:915-934`) | source-verified | PASS |
| Distinct finished good | `processed_bouquet` (`:945`) with its own register 4,200c/kg (`:169`) | source-verified | PASS |
| Source-derived pricing | `finishedGoodPriceCentsPerKg` (`:207-215`); grade from the source florist grade (`:949-957`) | source-verified | PASS |
| Packaging state | `packaged` argument adds 3c/kg and 7 days (`tools/registry/value-added-processing.ts:131`, `:137`; engine `:854-856`, `:903-904`) | source-verified | PASS |
| It is an option of the grading line | it is a separate line with its own build and its own batch tool; the bench cannot invoke it | source-verified | **PARTIAL - FG-05** |

## Trace

`build_processing_line {kind: 'bouquet'}` -> `buildProcessingLine` (capital, NAV structure, `ALREADY_INSTALLED` guard). `process_value_added_batch {lineId, lotId, packaged?}` -> `processValueAddedBatch` -> bunch lot converted to kg by catalog net weight -> capacity/yield/labour/energy -> `processed_bouquet` kg lot graded from the source flower grade -> ledger. The bouquet is therefore a real, priced, second-stage value-added product. What it is not is an optional step inside the `flower_grading` bench: an agent must own and operate two separate lines to grade and then arrange bouquets.

## Findings

- FG-05 (Medium): the bouquet is a sibling line, not a stage of the grading line.
