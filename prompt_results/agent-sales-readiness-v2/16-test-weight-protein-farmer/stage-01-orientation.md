# Stage 1 - Orientation

Does `buildObservation` expose test weight, protein band and the quality-price
schedule before sale?

## Trace

The sales slice (`src/farmbench/engine/observe-views.ts:780`) publishes per lot:
`grade` (`:839`), `gradeDiscountRate` (`:797-798`, `:841`), `proteinPct` (`:844`),
`testWeightLbPerBu` (`:845`), `moisturePct` (`:846`) and the authoritative
`spotQuoteCentsPerUnit` (`:823`, `:855`). The shape is `SaleableLotObservation`
(`observe.ts:1596-1632`).

The values come from `readGrainLotQuality` (`harvest.ts:986`), which reads
`lot.testWeight` and `lot.proteinPct ?? lot.harvestReport.proteinPct`
(`:1002-1009`). The price schedule is only the discount table plus the quote;
there is no separate protein-premium schedule surfaced.

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Test weight | published | observe-views.ts:845 | source-verified |
| Protein | published | observe-views.ts:844 | source-verified |
| Grade + rate | published | observe-views.ts:839-841 | source-verified |
| Quote | `spotQuoteForLot` | observe-views.ts:823 | source-verified |
| Enabling tool | `sell_spot` | observe-views.ts:870 | source-verified |

## Assessment

Observable: yes. The agent sees both bands and the resulting rate, but not a protein-premium schedule (malting is 0% at spot).
