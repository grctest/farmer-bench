# Stage 5 — Quality and grade

**Stage verdict: Partial.** Sufficiency, fruit-set quality, barley protein and potato excess-N grade all read the same credited soil-N pool, so the net credit does reach quality and value. But because settlement can manufacture phantom N and no consumer honours the settlement stamp, a test can inflate quality beyond what one real credit permits. A caller still cannot forge a nitrate value (the test reads state), and the prompt's cited consumer `yield.ts#biologicalYield` is an imprecise citation for the direct N→quality coupling.

## Complete trace

| Element | Source-verified detail |
|---|---|
| Public tool | Reads: `get_soil_report` (`observe.ts:905`), `get_field_status`/`get_corn_mrtn_n_rate_band` (`observe.ts:690`). No direct "quality" tool is a settlement input; quality settles at harvest. |
| Handler / mutation | `agronomy.ts:1431-1442` `applyCropNutrientUptake(amendedSoil, stand, cropGdd)` returns `nutrientQuality`; `:2017-2018` multiplies it into the stand's daily quality product. |
| Night caller | `finance-system.ts:189` Night settlement updates `field.soil`; the next agronomy tick reads that pool. |
| Observation | Field observation publishes explain split and yield limiters (`observe-views.ts#harvestExplainView`); `get_soil_report` publishes the credit and `decisionValidity`. |
| Ledger effect | None at quality time; value settles through harvest lot grading and sale (out of scope for the credit value). |
| Exact quality consumers | `crop-nutrients.ts#nitrogenStressFactor` call (`:260`, via `yield.ts#nitrogenStressFactor:104-111`), `#nitrogenFruitSetFactor` (`:89-122`, called `:306`), `#barleyProteinPctFromNitrogen` (`:129-147`, called in `crop-operations.ts:652`, `crop-completion-harvest.ts:982` reading `field.soil.nitrogenKgHa`), `crop-quality.ts#potatoExcessNitrogenGradeFactor` (`:122`, called via `field.soil.nitrogenKgHa` at `:971,:1003`), `yield.ts#biologicalYield` (`:29-34`, `potential × dailyQualityProduct`). |
| Evidence class | **source-verified**. |

## Evidence matrix

| Claim | Evidence class | Source symbol | Finding | Gate |
|---|---|---|---|---|
| Net credited N reaches sufficiency | source-verified | `crop-nutrients.ts:258-261` `nitrogenStressFactor((uptake+fixation)/potential)` | none | Quality and grade |
| Net credited N reaches fruit-set/quality | source-verified | `crop-nutrients.ts#nitrogenFruitSetFactor:89-122`, invoked `:306` | none | Quality and grade |
| Net credited N reaches barley protein grade | source-verified | `crop-operations.ts:625-654`, `crop-completion-harvest.ts:982-989` | none | Quality and grade |
| Net credited N reaches potato excess-N grade | source-verified | `crop-quality.ts:122-126`, `:971,:1003` | none | Quality and grade |
| `biologicalYield` consumes the folded daily quality | source-verified | `yield.ts:29-34` | F-06 (citation only) | Quality and grade |
| A forged caller nitrate cannot manufacture quality | source-verified | `createSoilTestRecord`/`measureComposite` take no nitrate argument; invalidated analytes → `null` credit (`soil-test.ts:490-496`) | none | Quality and grade |
| Phantom N can inflate quality | source-verified (arithmetic) | settlement top-up (`soil-test.ts:552-556`) raises `soil.nitrogenKgHa`, which feeds the consumers above | F-01 | Quality and grade |

## Assessment

The causal chain from credited soil N to crop quality is real and single-authority: one pool (`soil.nitrogenKgHa`, invariant-equal to nitrate + ammonium) is read by `applyCropNutrientUptake`, `nitrogenFruitSetFactor`, the barley-protein response and the potato excess-N grade, and the resulting `nutrientQuality` is one of the daily quality factors multiplied by `biologicalYield`. A caller cannot declare nitrate, so a forged test cannot manufacture quality. What *can* inflate quality is F-01: repeated tests top the pool back up to their own measurements, and no consumer checks the settlement stamp, so more N is available to the crop than one real credit permits. The prompt's citation of `yield.ts#biologicalYield` as the quality consumer is directionally correct but imprecise — the direct N-quality couplings live in `crop-nutrients.ts#nitrogenFruitSetFactor` and `#barleyProteinPctFromNitrogen` (F-06, documentation only).
