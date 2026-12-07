# Stage 1 - Orientation

Do observation and quality reads expose protein, moisture, germination and malting contract terms?

## Evidence matrix

| Field | Evidence | Class |
|---|---|---|
| Protein | `harvestReport.proteinPct` persisted at `src/farmbench/engine/crop-operations.ts:607`; quality slice `src/farmbench/engine/observe-views.ts:844` | source-verified |
| Moisture | `lot.moisturePct` read at `src/farmbench/tools/registry/markets-specialty.ts:1452-1454` | source-verified |
| Germination | `harvestReport.germinationPct` / `lot.germinationPct` (`markets-specialty.ts:1455-1457`) | source-verified |
| Malting terms | `get_specialty_terms` (`markets-specialty.ts:765`) over `SPECIALTY_PROGRAMME_TERMS` `malting_barley` (`specialty-contracts.ts:735-757`) | source-verified |
| Spec band | `MALTING_PROTEIN_BAND_PCT` (`crop-quality.ts:1862`), moisture 13.5, germination 95 published in error payloads (`markets-specialty.ts:1433-1440`) | source-verified |
| Premium | `get_quality_schedule` `maltingPremiumCentsPerBu` (`src/farmbench/tools/registry/quotes.ts:376`) | source-verified |
| Feed discount | **not exposed** (`quotes.ts:350-403`, F40-04) | source-verified |

## Trace

The agent can read the current lot's protein/moisture/germination, the programme terms and the protein band either from `get_specialty_terms` or from the `MALTING_SPEC_REQUIRED` error payload, which publishes the full band (`protein 9-12.5`, `moisture 0-13.5`, `germination 95-100`) and the enabling tool. The feed fallback price is not published anywhere on the read side.

## Result

Partial. Three of four specs and the contract terms are exposed; the downside price is not (F40-04).
