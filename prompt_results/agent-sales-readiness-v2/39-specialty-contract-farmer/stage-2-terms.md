# Stage 2 - Terms

Are `SPECIALTY_PROGRAMME_TERMS` the real catalog terms the tool uses, not a copied constant?

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Table | `src/farmbench/engine/specialty-contracts.ts:684-1039` | source-verified |
| Catalog presence | no `ip_corn`/`malting_barley`/`high_oleic` rows in `src/farmbench/catalog/data/**/*.json` (grep) | source-verified |
| Signing consumes it | `markets-specialty.ts:483-517` (`terms`, `premiumCentsPerBu`) | source-verified |
| Settlement consumes it | `markets-specialty.ts:1352-1357` (`specialtyProgrammePremiumCentsPerBu`) | source-verified |
| Gates consume it | `specialty-contracts.ts:1200-1267` | source-verified |
| Caller cannot override | programme id echoed/rejected (`markets-specialty.ts:545-551`) | source-verified |

## Trace

The terms drive documents, approved SKUs, premium, unit, slots, recurrence, shortfall and crop scope. They are not a copy of catalog data - the catalog holds no programme rows - so the tool uses the engine table consistently, but the data is code-resident and the premiums are provisional (`estimate/low` implied by surrounding comments, not by a catalog provenance tag).

## Result

Partial. Consistent single source, but not catalog-backed (F39-02).
