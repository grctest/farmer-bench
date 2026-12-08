# Stage 2 - Quality

Does `maltingBarleyQuality` compute the spec from real crop state, not a displayed label?

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Helper | `src/farmbench/engine/crop-quality.ts:1888-1937` | source-verified |
| Live caller | `crop-quality.ts:2334-2348` inside the lot grade-refusal decision | source-verified |
| Protein origin | `barleyProteinPctFromNitrogen` at `crop-operations.ts:607` | source-verified |
| Moisture origin | persisted lot moisture | source-verified |
| Germination origin | persisted at harvest, decayed in storage (`crop-quality.ts:1519`, `:1584`) | source-verified |
| DON/Fusarium | `donAdjustedMycotoxinRisk` (`:1873-1885`), `MALTING_DON_REJECT_RISK_PCT = 50` (`:1864`) | source-verified |
| Band | `MALTING_PROTEIN_BAND_PCT = { min: 9, max: 12.5 }` (`:1862`) | source-verified |
| valueFactor consumed | **yes** at harvest (`crop-completion-harvest.ts:782`, `:1254-1266`); settlement does not read it (F40-02, corrected to Low) | source-verified |

## Trace

`maltingBarleyQuality` validates that protein, moisture and germination are finite and non-negative, clamps cumulative quality to 0..1, then reasons in a fixed order: DON/Fusarium -> protein band -> moisture -> germination. `accepted` also requires `cumulativeQuality >= 0.75`, and the grade is `malting` or `feed` with a `valueFactor`. The live caller uses the reason to refuse/downgrade the lot; settlement reads the persisted harvest report separately.

## Result

Functional as a state-derived quality gate. Its `valueFactor` output feeds harvest lot valuation (`crop-completion-harvest.ts:782`) but not settlement, which re-derives the spec through `maltingContractClaimStatus` (F40-02, corrected to Low).
