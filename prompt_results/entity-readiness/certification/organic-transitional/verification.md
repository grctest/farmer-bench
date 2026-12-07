# Verification - transitional organic certification

## Method

Source-first audit of the current tree (`src/farmbench/engine/certifications.ts`, `src/farmbench/catalog/data/certifications/certifications.json`):

- Catalog row `organic_transitional`: 0 transition years, 9% premium, 1,500c/acre, 2 records, 35% audit, 15 crops.
- Engine row `ORGANIC_TRANSITIONAL_DEFINITION` (line 29): same economic terms, `crop_ids: ['*']`.
- `certificationsWithTransitional` merges the engine definition for the organic category.
- Shared record/audit/sale pipeline as verified in the organic audit.

## Not verified

- Any runtime outcome or profitability (no probe).
- Which list (`['*']` or the 15 crops) the live sale path uses was not traced further; the discrepancy itself is the finding.
