# Stage 1 - Orientation

Does `buildObservation` surface lot grade, buyer bids and any discount schedule
before a sale?

## Trace

`buildObservation`'s sales slice is built in `salesSlice` in
`src/farmbench/engine/observe-views.ts:780`. For each saleable lot it publishes
`grade`, `gradeDiscountRate`, `buyerStandingMultiplier`, `netQuoteCentsPerUnit`,
`proteinPct`, `testWeightLbPerBu`, `moisturePct`, `phiViolated`,
`mycotoxinRiskIndex`, `sampleGradeSuspected`, wet-holding clock, the
moisture-discount preview, the authoritative `spotQuoteCentsPerUnit`, its
`spotQuoteSource`, `traceable`, and `enablingTool: 'sell_spot'`
(`observe-views.ts:834-871`). The shape is declared as `SaleableLotObservation`
in `src/farmbench/engine/observe.ts:1596`.

The `gradeDiscountRate` shown is `canonicalGradeDiscountRate(quality.grade)`
(`observe-views.ts:797-798`), while the authoritative quote comes from
`spotQuoteForLot` (`observe-views.ts:823`). These can differ when the stored
grade is not the effective grade: `spotQuoteForLot` prices
`effectiveGradeForLot(lot)` (`src/farmbench/engine/markets.ts:785`), which applies
persisted refusal/bruise/chilling/mycotoxin caps (`src/farmbench/engine/drying.ts:970`).

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Tool | `buildObservation` (engine read, surfaced via status tools) | observe-views.ts:780 | source-verified |
| Grade | published per lot | observe-views.ts:839 | source-verified |
| Discount rate | `canonicalGradeDiscountRate(grade)` | observe-views.ts:797 | source-verified |
| Buyer bid | `spotQuoteForLot` + standing multiplier | observe-views.ts:823, markets.ts:763 | source-verified |
| Enabling tool | `sell_spot` | observe-views.ts:870 | source-verified |
| Persisted state | read-only projection, no mutation | observe-views.ts:794 | source-verified |

## Assessment

Exposed and observable: yes. The agent sees grade, its rate, a quote and the next
tool before selling. Minor drift: the displayed `gradeDiscountRate` uses the raw
stored grade while the quote uses the effective grade, so a mycotoxin/refusal lot
can show a 0% rate next to a `sample` quote.
