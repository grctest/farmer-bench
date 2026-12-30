# Traceability

## Scope

Check `traceabilityComplete`; does an incomplete chain change acceptance, or only emit a notice?

## Source chain (`source-verified`)

`src/farmbench/engine/food-safety.ts#traceabilityComplete` (line 463) returns true when a lot has:

- a stable `id` and `productId`, **and**
- one of: `seedLotId`, `processedFromLotId`, `seedLot`, `harvestReport`, or a typed/string `origin` (including `origin.herdId`).

Live callers:

| Caller | Enforcement |
|---|---|
| `lotConsumptionBlock` (`food-safety.ts:928-951`) | Returns `TRACEABILITY_INCOMPLETE` **only when** `options.requireTraceability !== false`. |
| `sell_spot` (`markets-tool-sell-spot.ts:430`) | Passes `requireTraceability: residueTestRequired(lot.productId)` — false for corn/wheat/soybean/etc. |
| `sell_product` (`markets.ts:1195`) | Same: `requireTraceability: residueTestRequired(lot.productId)` — true for milk/eggs/meat/honey. |
| `sellLivestockProduct` (`registry-livestock-sales.ts:848-858`) | Explicit `TRACEABILITY_INCOMPLETE` refusal for `residueTestRequired` products. |
| `value-added-processing.ts:685` | Requires `traceabilityComplete` to process a lot into a finished good. |
| `observe-views.ts:1818` | Publishes `traceable` / `provenanceLotId` (`'UNTRACEABLE'`) in the sales readout. |
| `finishedGoodSaleBlock` (`food-safety.ts:495`) | Block for `processed_*` lots with incomplete lineage. |

Important: `residueTestRequired` (`food-safety.ts:47`) is true only for `RESIDUE_TESTED_PRODUCTS` (eggs, milk, pork, piglet, graded-carcass, meat-chicken, lamb, cull-cow, beef-calf, spent-hens, honey_extracted) plus `processed_*`. It is false for every grain crop.

## Runtime probe (seed 1) — `runtime-probed`

```text
bare corn lot (no origin/harvestReport):   traceabilityComplete=false -> sell_spot OK, revenue 46,000
harvested corn (harvestReport present):    traceabilityComplete=true  -> sell_spot OK, revenue 46,000
bare milk lot:                             traceabilityComplete=false -> sell_product TRACEABILITY_INCOMPLETE
                                           (lotIds ["A-BARE-MILK"], enablingTool "manage_livestock action:inspect")
```

## Verdict for this stage

**Advisory for grain; enforced for residue-tested animal products.**

- An incomplete chain changes acceptance for animal products (hard `TRACEABILITY_INCOMPLETE`) and for `value-added-processing`, so it is not notice-only there.
- For crop sales it is only a readout: a bare corn lot with no chain still sold at full price. This contradicts `lat.md/compliance-trade.md` ("Food safety": "Residue tests, withdrawal periods, and lot traceability gate animal and crop sales").

## Suggested fix

- In `sell_spot` (and the other grain outlets that call `lotConsumptionBlock`), enforce `requireTraceability` for grain lots (at least `true` unless the lot is a knowingly exempt spot sale). `traceabilityComplete` is cheap and already computed.
- Alternatively, if grain traceability is intentionally advisory, correct `lat.md/compliance-trade.md#Food safety` to say traceability gates animal and processed sales only.
- Add a test that a grain lot lacking `harvestReport`/`seedLotId` is refused `TRACEABILITY_INCOMPLETE` at `sell_spot`.
