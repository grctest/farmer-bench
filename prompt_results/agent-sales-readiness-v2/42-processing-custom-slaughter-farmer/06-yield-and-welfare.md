# 06 Yield and welfare

## Scope

Do dressing yield and welfare multipliers change the dressed value posted as a receivable?

## Source map

- `src/farmbench/engine/livestock-processing.ts#MEAT_DRESSING_SHARE` (line 50) — broiler 0.72, layer 0.70, feedlot 0.62, swine 0.74, sheep 0.50, dairy_cow 0.55, beef_cow_calf 0.60.
- `src/farmbench/engine/livestock-processing.ts#carcassWeightLb` (61), `dressingShareFor` (79).
- `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts` (the shared lot helper with `dressingShare`).
- `src/farmbench/engine/livestock-processing.ts#processorTransportSettlement` (1160) — applies `welfarePremiumMultiplier(...) * transport.payoutMultiplier`.
- `src/farmbench/engine/livestock-welfare.ts#welfarePremiumMultiplier` — the published welfare-to-price curve.
- `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier` (930).
- Docs: `lat.md/livestock.md` (Dairy and processing), `lat.md/livestock-systems.md#Welfare and husbandry`.

## Probe evidence

`probes-current/probe-dressing-welfare.seed1.ts` / `.out`. Staged feedlot pen disclosed: bought through `buy_livestock`, arrival marker cleared, weighed pen set to 600 kg gross. The dispatcher, quote and ledger are the real ones.

### Dressing yield changes the receivable

A 600 kg feedlot animal converts to:

- `600 kg × 2.20462 = 1,322.77 lb` live weight;
- `× 0.62 dressing = 820.1 lb` carcass;
- `× 210 c/lb` (`graded-carcass` catalog price) `= 172,225 c/head`;
- `× 4 head = 688,900 c`;
- `× gradeMultiplier(standard) 0.72 = 495,936 c = basePayoutCents` reported by the tool.

The response also publishes `payoutBasis: "graded-carcass at 62% dressing per head (standard)"`. This matches the published table exactly, so the dressing share is applied once, from the shared `livestockProductLotAmounts` helper, and is not a caller argument (`dressingShare` is in the ignored argument list in `registry-livestock-depth.ts` for the sibling outlet).

### Welfare changes the receivable

| Pen | `welfareScore` | `welfareMultiplier` (`deliveryAcceptance.priceMultiplier`) | `transportPayoutMultiplier` | `payoutCents` |
|---|---|---|---|---|
| Healthy (health 95, condition 4) | 83 | 1.041 | 1.010 | **500,895** |
| Poor (health 75, condition 2.5) | 79 | 1.032 | 1.001 | **496,432** |

The delta is 4,463 c on a 4-head delivery. `payoutCents = round(basePayoutCents × transportPayoutMultiplier)` where `transportPayoutMultiplier = round(welfarePremiumMultiplier(welfare) × transport.payoutMultiplier, 3)`; the welfare multiplier is the canonical `welfarePremiumMultiplier` shared with the live auction and product sales.

### Grade is state-derived, not caller-supplied

`beefCarcassGradeForHerd` / `meatChickenGrade` / `swineCarcassGradeForHerd` produce the grade and `gradeMultiplier` from persisted weight, health, condition, disease and feed-conversion state. A caller `grade` / `avgWeightKg` argument is rejected or echoed in `ignoredArgs`.

## What is broken or missing

1. **No pre-sale quote.** The dressing share and welfare multiplier are only published in the `send_to_processing` response after head is removed. There is no read path for `dressingShareFor`, the carcass weight, or the expected payout.
2. **The grade ceiling is hard to reach without the ration tool.** `beefCarcassGrade` caps at `standard` whenever `evaluateRation('feedlot', feedLotComponents)` is incomplete (`livestock-processing.ts` around 400). A bought feedlot pen had an incomplete ration in the probe, so both pens priced at `standard` and only the welfare multiplier separated them. That is intended state coupling, but the agent has no readout of the cap before committing.
3. **`welfareMultiplier` and `publishedWelfareMultiplier` duplicate** the same value (`deliveryAcceptance.priceMultiplier` and `welfarePremiumMultiplier(welfare.score)`); the **actually applied** multiplier is `transportPayoutMultiplier` (welfare × 0.97 transport). The response names both without stating which one moved the payout, so an agent reading `welfareMultiplier` will compute 495,936 × 1.041 ≠ 500,895.

## Fix

- Expose a pure `processorQuoteForHerd` read (see [01-orientation.md](01-orientation.md)) returning `dressingShare`, `carcassWeightLb`, `carcassGrade`, `gradeMultiplier`, `welfareMultiplier`, `transportPayoutMultiplier` and `expectedPayoutCents` before a sale.
- Rename/annotate the response fields so the applied multiplier is explicit: publish `appliedPayoutMultiplier` = `transportPayoutMultiplier` and keep `welfareMultiplier` as the published curve value only.
- Include the `feedLot.components`/ration completeness in the herd readout so the grade ceiling is visible.

## Status

- Evidence class: `source-verified` + `runtime-probed` (`probe-dressing-welfare.seed1`).
- Outcome: **verified** — dressing yield and welfare both change the posted receivable.

