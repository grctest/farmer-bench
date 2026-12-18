# Stage 3 - Premium helper

**Question:** find live callers of `welfarePremiumMultiplier`; does a score above 65 raise cash?

## The helper

`src/farmbench/engine/livestock-welfare.ts#welfarePremiumMultiplier` (`livestock-welfare.ts:74-90`):

```ts
// score < 50
0.9 + (score / 50) * 0.1                // 0.9 at 0, 1.0 at 50
// score >= 50
1 + max(0, (score - 65) / 35) * 0.08    // 1.0 through 65, 1.08 at 100
```

rounded to three decimals. `WELFARE_PREMIUM_FLOOR = 65` and `WELFARE_MAX_PREMIUM = 0.08` (`livestock-welfare.ts:24,27`).

## Live callers (verified 1 by 1)

| Caller | Line | What it does with the value | Reaches cash? |
|--------|------|----------------------------|---------------|
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | 1073 | folded into `settlementStageMultiplier` (1226-1230), then `baseRevenueCents` (1242-1245), then the ledger (`livestockSaleBookValueEntries` / `postLedgerEntry`, 1487-1497) | **Yes** - cash or `receivables` |
| `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock` | 2795 | multiplies `priceCentsPerHead` (2796-2801), which becomes `revenueCents = head * price` (2872) and the posted proceeds (`livestockSaleBookValueEntries`, 2956-2972) | **Yes** - cash |
| `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` auction branch | 411 | multiplies the auction base before the bid ladder and reserve (412-423) | **Yes** - cash through `auctionSale` |
| `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` processor branch | 787 | `(acceptance.priceMultiplier / welfarePremiumMultiplier) * transportOutcome.payoutMultiplier` -> `amountCents` (782-798) | **Yes** - `receivables` |
| `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` | 1016 | `priceMultiplier = 1 + welfarePremium - weightPenalty` (1017-1018); consumed by the processor branch above | **Yes** (via the caller) |
| `src/farmbench/engine/livestock-processing.ts#processorTransportSettlement` | 1140 | `welfarePremiumMultiplier * transport.payoutMultiplier` -> `payoutMultiplier` (1138-1143), consumed by `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1806-1833`) | **Yes** - `receivables` |
| `src/farmbench/engine/livestock-welfare.ts#herdWelfare` | 213 | `WelfareReport.premiumMultiplier` - read by observation, `get_welfare_report` and certification card | No (readout) |
| `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` | 4201 | observation readout | No (readout) |
| `src/farmbench/tools/registry/markets.ts` `send_to_processing` result | 2000 | `publishedWelfareMultiplier` readout | No (readout) |
| `src/farmbench/tools/livestock/registry-livestock-depth.ts` processor result | 889 | `welfareMultiplier` readout | No (readout) |

## Verdict on the suspected seam

**Disproven - the premium is not advisory.**

Probe P6 is the cleanest single-call proof at the processor door (seed 1, day 1):

```
send_to_processing {species:'layer', headCount:10}
-> OK
welfareScore: 80, welfareMultiplier: 1.034, publishedWelfareMultiplier: 1.034
basePayoutCents: 1500 -> welfareBasePayoutCents: 1504
processor standing 50 -> 52
receivable PROC-0-1-1, due day 15
```

The +34c welfare premium is partly offset by the 3% transport shrink (-45c), but the welfare term is present and posted. Probe P3 shows the product path: 10 eggs at 320c/dozen -> `revenueCents: 277`, whereas the unmultiplied base is 267c (10/12 x 320), i.e. the 1.039 multiplier at score 82 is in the settled number.

## Findings in this stage

### F3 (Medium) - product welfare prices the species average, not the lot's source herd

`sellLivestockProduct` builds `welfareHerds` as *every* herd of the product's species (`registry-livestock-sales.ts:702-705`) and computes `welfareScore` as a head-weighted average over them (`1056-1073`). But the same function already resolves the lot lineage into `lineageHerds` (`741-749`) and uses that for the sale gate (`750-755`). Consequences:

- a sick herd drags down (or a healthy herd subsidizes) the premium on a lot that came from one herd;
- the egg-housing premium is source-herd-aware (`eggSourceHerd`, `722-740`) while the welfare multiplier on the same sale is not - two prices for the same question.

**Fix:** when `lineageHerds` is non-empty, compute `welfareScore` over `lineageHerds` instead of `welfareHerds` (`registry-livestock-sales.ts:1056-1073`); keep the species-wide average only as an untraceable-lot fallback, and publish which basis was used.

### F1 (High) - the processed-lot welfare snapshot is only honoured for meat-chicken

The code comment at `registry-livestock-sales.ts:1045-1047` states the intent: "A processed meat lot has no live herd left at sale time; its carried processing-time welfare score is the authority so a low-welfare batch cannot regain the premium simply by being processed before sale." The implementation collects `processedWelfareScores` only when `productId === 'meat-chicken'` (`1048-1055`). For `spent-hens`, `pork`, `lamb`, `graded-carcass`, `cull-cow` and `beef-calf` the carried `processingQuality.welfareScore` (written by `process_livestock`, `animal-care.ts:1403-1410`) is ignored: with no live herd the multiplier becomes 1.

Probe P4 (seed 1):

```
process_livestock {headCount:1, product:'spent-hens'} -> lot welfareScore 80
sell_product {product:'spent-hens', qty:1}   -> OK, revenue 155c (1.034 applied)
process_livestock {headCount:59}             -> herd gone
sell_direct {channel:'direct_local', crop:'spent-hens', quantity:60} -> OK, revenue 9000c
                                                (= 150c/head; 1.034 would be 9310c)
```

So a high-welfare batch loses its earned premium, and symmetrically a low-welfare batch escapes the below-50 penalty, once the herd is removed. The `meat-chicken` exception is the only reason the stated intent holds at all.

**Fix:** derive `processedWelfareScores` from every sold lot with `processingQuality.welfareScore` (not just meat-chicken), take the minimum (worst lot), and use it whenever no live source herd remains (`registry-livestock-sales.ts:1048-1073`). `InventoryLotState.processingQuality` is already typed (`src/farmbench/engine/state/storage-state.ts:172`).

### F7 (Medium) - pre-sale cull quotes omit the multipliers that settlement applies

- `src/farmbench/tools/livestock/registry-livestock.ts#cullQuoteForHerd` (`2587-2622`) applies `procedureSaleMultiplier` but **not** `welfarePremiumMultiplier`, while `sellLivestock` applies both (`2794-2801`).
- `src/farmbench/tools/registry/quotes.ts#get_cull_quote` (`424-482`) does not even call `cullQuoteForHerd`: it re-derives from `DEFAULT_CULL_WEIGHT_KG` / `DEFAULT_CULL_PRICE_CENTS_PER_KG` and a caller `cullClass`, ignoring the herd's persisted weight, condition and class.
- The observation `culls` slice (`src/farmbench/engine/observe-views.ts:1554-1587`) also publishes a quote with neither the procedure nor the welfare multiplier.

The agent therefore sees a pre-sale cull number that can differ from settlement by both the procedure term (0.97..1.03) and the welfare term (0.9..1.08).

**Fix:** make `get_cull_quote` and the `culls` slice call `cullQuoteForHerd` plus `welfarePremiumMultiplier`, ideally through one exported `cullSettlementQuote(state, herd)` that `sellLivestock` also uses.

## Verdict for the stage

**Works.** The helper is live and value-bearing in five settlement paths. The fidelity gaps are F1 and F3 (which herd / which lot the score belongs to), not dead wiring.
