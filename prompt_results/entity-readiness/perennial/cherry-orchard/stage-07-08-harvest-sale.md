# Stages 7–8: Harvest/grade and sale/outlet gates

Fixed setup: seed 42 · current ruleset · opening "standard diversified farm" · horizon 365 days.
Runtime: not re-probed. **source-verified** unless labelled.

## Stage 7 — Harvest and grade

### Evidence matrix

| Item | Detail | Source symbol (file:line) |
|---|---|---|
| quantity | `max(1, round(acres × yieldLb × qualityFactor × trainingYield))` | `perennial-blocks.ts:891-899` |
| grade thresholds | ≥0.85 `US No. 1`; ≥0.7 `US No. 2`; else `sample` | `perennial-blocks.ts:900-905` |
| grade factors | 1 / 0.85 / 0.65 | `perennial-blocks.ts:906-907` |
| value | `round(quantityLb × priceCentsPerLb × gradeFactor)` | `perennial-blocks.ts:908-910` |
| history record | `recordBlockYield(state,field,qualityFactor,clock)` | `perennial-blocks.ts:911` |
| score bound | `min(1, round(score×100)/100)`; history `.slice(-MAX)` | `perennial-blocks.ts:593-596`; `MAX 233` |
| lot | `FRUIT-<fieldId>-<year>`, `productId: cherry`, unit `lb`, instant-sale basis | `perennial-blocks.ts:947-963` |
| sale redirect | `saleRedirect: ['sell_perennial_fruit']` | `perennial-blocks.ts:978` |
| invariants | crop/load/score/history bounds | `src/farmbench/engine/state/invariants-extra.ts:485-502` |

Trace: harvest computes the quality factor from persisted block state, mints one lot, records one bounded annual
observation, and backfills skipped years for the biennial series (`perennial-blocks.ts:915-936,822-847`).
The grade is derived from the engine factor, not a caller grade.

Note (CH-E, Low): `recordBlockYield` returns state unchanged when a `skipped` marker already exists
for the same year (`perennial-blocks.ts:575-583`), yet `harvestBlock` has already minted the lot. No
current public tool writes a current-year skip marker, so this is latent.

## Stage 8 — Sale and outlet gates

### Evidence matrix

| Item | Detail | Source symbol (file:line) |
|---|---|---|
| tool | `sell_perennial_fruit` (`lotId`/`lot_id`) | `registry/perennial-blocks.ts:375-393` |
| handler | `sellPerennialFruitLot` | `perennial-blocks.ts:1001-1124` |
| lot identity | must be perennial product, qty > 0 | `perennial-blocks.ts:1040-1046` |
| instant-sale assertion | relabelled basis → `INSTANT_SALE_ONLY` | `perennial-blocks.ts:1047-1051` |
| grade gate | `sample` → `QUALITY_REFUSED` | `perennial-blocks.ts:1055-1057` |
| lien gate | `lienSaleGuard` → `SALE_REQUIRES_LIEN_RELEASE` | `perennial-blocks.ts:1058-1061` |
| price | `round(lot.valueCents / lot.quantity)`; no external quote | `perennial-blocks.ts:1062-1065` |
| revenue | `lot.valueCents` | `perennial-blocks.ts:1070-1073` |
| ledger | debit `cash`, credit `crop_sales`, once | `perennial-blocks.ts:1074-1086` |
| inventory | lot fully consumed | `perennial-blocks.ts:1092-1096` |
| other outlets | donation/forced sale/processing share the refused-grade disposal gate | `registry/community.ts:232-234`; `registry/market-channels.ts:172-183,650-669`; `registry/value-added-processing.ts:45-47` |

Trace: there is no caller price parameter on the settlement path; the lot's stored quality-adjusted value is
authoritative. A refused grade cannot settle at any outlet; the paid `disposePerennialFruitLot`
(`perennial-blocks.ts:1133-1190`) is the only exit and it mints no revenue (debit `losses`, credit
`cash`). A lien-blocked sale returns a specific code and leaves the lot in inventory.

**Stages 7–8 verdict: fully functional.** No money-mint or bypass path found.
