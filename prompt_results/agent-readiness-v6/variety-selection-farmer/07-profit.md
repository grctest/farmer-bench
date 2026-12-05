# 56-7 Profit

Gate verdict: **Technical money path source-traced; economic viability NOT established.**

| Flow | Settlement | Ledger/NAV | File:symbol | Evidence class | Verdict |
|---|---|---|---|---|---|
| seed premium | catalog variety premium% or engine seedCost/acre spread vs 10000c base, less availability discount; order cost = unit price × fulfilled qty − bulk tier | prepaid posting at order; deposit 10% forfeited on cancel | `registry/inputs.ts:243-262`; `input-market.ts#placeInputOrder:795-815` | source-verified | Pass |
| deposit/refund | cancel refunds prepaid − deposit share (seed) / in full (other), date-dependent fee | balanced refund entries | `input-market.ts#cancelInputOrder:378`; `specialty-contracts.ts#seedOrderCancellationFeeCents:403` | source-verified | Pass |
| refusal/short fill | strike/stock-out refusals post nothing and return original state; partial fills charge fulfilled qty only (`PARTIAL_FILL`) | cash unchanged on refusal | `input-market.ts:677-686,697-709,959` | source-verified | Pass — no money mint on short fill found |
| establishment/yield | varietyYieldFactor × soilClass × seedbed/setup × population → `yieldPotentialPerAcre`; GDD target clamped to catalog curve | stand valuation terms priced at reference price − 20% harvest cost | `crop-completion.ts:998-1019,1062-1127` | source-verified | Effective (source) |
| grade/market | harvest grading incl. `soilGradingQualityFactor` (compaction/stone/lime), then sale outlets price lots | `growingCropValueCents` interim NAV; terminal `computeNav` | `crop-valuation.ts#growingCropValueCents:47`; `scoring.ts#computeNav:782` | source-verified | Pass (source) |
| repeat/year boundary | variety availability window (`varietyOrderAvailability` by orderDay) re-evaluated per order; no persisted ranking to carry over | ordinals absolute | `catalog/varieties.ts#varietyOrderAvailability:188` | source-verified | Partial: second season re-ranks from scratch because nothing was persisted (VS-01) |

Economics separation: (Technical) premium→deposit→fill→plant→yield→grade→NAV is wired with once-only postings on the traced paths. (Economic) whether the premium for the "right" variety beats its yield-factor gain (engine spread 0.92–1.06 for corn) over a season is **not proven** — no probe run, and the committed reference driver (committed-artifact) does not exercise variety matching. Verdict: **Not established.**
