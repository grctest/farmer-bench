# Stage 8 — Sale and outlet gates

## Scope

Verify `sellPerennialFruitLot` prices from `round(lot.valueCents / lot.quantity)`
with no external quote, honours `lienSaleGuard`/`SALE_REQUIRES_LIEN_RELEASE`,
and that any other outlet that accepts the fruit lot applies the same grade and
lien gates. A caller-supplied price or a bypass sale is a money-mint finding.

**Verdict: partially functional.** The primary outlet is correct, caller-proof
and single-posting. Two gaps remain:

- **F-02 (Medium)** — `process_harvest_lot` re-grades a `sample` peach lot to `A`
  and boosts its `valueCents`; the resulting graded lot still passes
  `sell_perennial_fruit` because its grade is no longer `sample` and an unstamped
  `fruitSaleBasis` is treated as instant-sale. The "refused at every outlet"
  invariant therefore has a reachable bypass.
- The other outlets fail closed (spot/direct refuse the unpriced crop; donation,
  processing and forced-sale route a refused lot into the paid disposal), but
  the sale refusal payload on `sell_perennial_fruit` and `remove_perennial_block`
  does not name the lien-release tool for the sale path.

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Price from `round(valueCents / quantity)`, no external quote | pass | source-verified | `perennial-blocks.ts:1184-1187`; `:1191-1192`; no market price or caller price enters the settlement |
| Rejects non-perennial lot / zero quantity | pass | source-verified | `:1158-1166` `NO_SUCH_LOT` |
| Refuses an ornamental bunch lot | pass | source-verified | `:1150-1153` `bushelOnlyLotBlock` → `FRUIT_FLOWER_LOT_CODE` |
| Refuses a relabelled cooled lot | pass | source-verified | `:1168-1173` `isFruitInstantSaleBasis` → `FRUIT_INSTANT_SALE_ONLY_CODE` |
| Refuses `sample` grade | pass for the direct outlet | source-verified | `:1177-1180` `FRUIT_REFUSED_GRADES` → `QUALITY_REFUSED` |
| Lien gate before sale | pass | source-verified | `:1181-1183` `lienSaleGuard(state.programsState?.applications ?? [], lot.id)` → `SALE_REQUIRES_LIEN_RELEASE` |
| Single ledger post cash / crop_sales | pass | source-verified | `:1195-1210` one `postLedgerEntry`; inventory consumed via `consumeInventoryQuantity` (`:1214-1218`); `finance.cashCents` from the ledger |
| No caller price key exists | pass | source-verified | the handler reads only `lotId`/`lot_id`; the generated closed schema includes only described/common keys (`registry.ts:100-110`); `sell_perennial_fruit` has no price argument in the description or handler |
| `sell_spot` cannot accept the fruit lot | pass (fail-closed) | source-verified | `spotQuoteForLot` asks `marketPrice(market, 'peach')` = 0 (`markets.ts:659-661`); `sellSpotLot` throws `UNPRICED_CROP` at `markets.ts:1049-1051` before any posting |
| `sell_direct` cannot accept the fruit lot | pass (fail-closed) | source-verified | `channel.crop_ids` contains no `peach` (`market-channels.ts:573-580`); even if it did, `basePrice` is 0 (`market-channels.ts:1248-1277`) → `INVALID_SALE` "no reference price available" |
| Donation / processing / forced-sale of a refused fruit lot | pass | source-verified | `community.ts:245-262`, `value-added-processing.ts:58-68`, `market-channels.ts:242-262` all route `isPerennialCropId && FRUIT_REFUSED_GRADES` through `disposePerennialFruitLot` (`perennial-blocks.ts:1256-1310`: `losses` debit / `cash` credit 2,500 ¢, lot consumed, no revenue) |
| Sound fruit lot donation | pass (0 cash, lien guarded) | source-verified | `community.ts:1500-1542` runs `lotSettlementGuard` before retiring inventory; no cash is posted |
| All outlets apply the same refused-grade gate | **fail (F-02)** | source-verified | `process_harvest_lot` (`postharvest.ts:508-700`) accepts a `lb` peach lot, sets `grade` via `postharvestProduceGrade` (`:668-670`, returning the line grade `'A'` when no storage loss/bruise/chill stamp exists) and `valueCents` = `valuePerKg × keptKg × (1 + premiumPct/100)` (`:636-642`, 10–22% by line). `sellPerennialFruitLot` then sees grade `'A'` (not in `FRUIT_REFUSED_GRADES`) and an unstamped `fruitSaleBasis` (`isFruitInstantSaleBasis` returns true for undefined, `perennial-blocks.ts:322-327`) and settles the lot at its boosted value |

## End-to-end trace

| Trace element | Value |
|---|---|
| Public tool / action | `sell_perennial_fruit` (order 150.55, `field_work`, phase `M/A/E`) |
| Schema | No hand-written schema; generated closed mutation schema from `fallbackInputSchema` (`registry.ts:100-110`); `lotId`/`lot_id` are included via description word match + `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:1392-1450`) |
| Availability predicate | phase `M`/`A`/`E`; no state predicate |
| Handler | `registry/perennial-blocks.ts:452-469` |
| Engine mutation | `sellPerennialFruitLot` (`perennial-blocks.ts:1124-1254`) |
| Scheduler / Night caller | none (synchronous); `advanceNight` does not touch fruit lots |
| Persisted state | `inventory` consumption, `ledger`, `finance.cashCents`; `lastPerennialHarvestYearIndex` unchanged |
| Observation / alert | `sell_perennial_fruit` response carries `priceCentsPerUnit`, `revenueCents`, `grade`, `saleBasis`, `holdingWindow`; `get_inventory` exposes the lot grade and value |
| Ledger / NAV settlement | one `cash` debit / `crop_sales` credit equal to `lot.valueCents`; inventory NAV drops by the same lot value, so book NAV nets to zero and cash rises |
| Key symbols | `sellPerennialFruitLot`, `disposePerennialFruitLot`, `FRUIT_REFUSED_GRADES`, `isFruitInstantSaleBasis`, `lienSaleGuard` |

## Notes

- The refused-grade gate is consistent across the four *sale/disposal* outlets,
  but the post-harvest line is a fifth path that rewrites the grade before the
  gate reads it. The bypass does not print cash for free: the line has capital
  (500,000–1,200,000 ¢), labour (0.25–0.8 min/kg at 25 ¢/min) and energy costs,
  which exceed the 10–22% value premium on a fruit lot. It is still a gate
  bypass and breaks the documented "only a paid disposal clears a refused
  grade" contract.
- `sell_perennial_fruit` is not in `REQUIRED_TOOL_ARGS`; an empty call returns
  `NO_SUCH_LOT` rather than `VALIDATION_ERROR` (F-06, Low).

## Evidence classes

- source-verified: every row above.
- runtime-probed: none.
- committed-artifact: `tests/unit/engine/enh-perennial-block-sale.test.ts`; not re-run.
