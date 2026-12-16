# Stage 5: Quality and grade

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Harvest and grade paths read stand nutrients | `lat.md/crops.md#Yield and harvest` |
| Reachable | Standing crop with soil N | same |
| Executed | Sufficiency feeds yield and protein factors | `src/farmbench/engine/crop-nutrients.ts#nitrogenFruitSetFactor`; `#barleyProteinPctFromNitrogen` |
| Effective | Net credited N changes sufficiency | same |
| Observable | Harvest summary and grade published | `src/farmbench/engine/harvest-summary.ts` |
| Settled | Lot grade and value at sale | `lat.md/crop-operations.md#Quality grading` |
| Repeatable | Per stand settlement | same |

## Trace and notes

- **F-05 (Low):** the prompt cites `src/farmbench/engine/yield.ts#biologicalYield` as the quality consumer, but the N effect reaches quality through `crop-nutrients.ts` sufficiency (Liebig min) and the protein/fruit-set factors; `yield.ts` is upstream of that. The citation is stale, not a broken path.
- A forged test cannot manufacture quality: test records are created only by the `soil_test` tool from field soil and seed, and the caller's sampling conditions are ignored (`field-work.ts:1131-1153`).
- Because the same nitrate is credited twice (F-01/F-02), the quality effect is not a clean measure of the test's contribution; the direction of the bias is extra N, not less.

Findings: F-05.
