# Stage 8 — Sale and outlet gates

## Scope

Verify `sellPerennialFruitLot` prices from
`round(lot.valueCents / lot.quantity)` with no external quote, honours
`lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE`, and that any other outlet that
accepts a fruit lot applies the same grade and lien gates. A caller-supplied
price or bypass sale is a money-mint finding.

## Design intent (docs)

`lat.md/crops.md` L152: fruit lots are instant-sale; `sellPerennialFruitLot`
settles at book value. `lat.md/marketing-channels.md`: escrow/lien and lot
settlement gates apply at every outlet.

## Trace

- **Tool:** `sell_perennial_fruit`
  (`registry/perennial-blocks.ts` L452–468), domain `field_work`, phase
  `M/A/E`. It reads only `lotId|lot_id`; no price/grade args are read or
  forwarded. (Schema parity note FY-APP-03.)
- **Engine:** `sellPerennialFruitLot`
  (`src/farmbench/engine/perennial-blocks.ts` L1124–1254):
  - Flower-bunch block → `FRUIT_FLOWER_LOT_CODE` (L1146–1148).
  - Unknown lot / non-perennial product / non-positive qty → `NO_SUCH_LOT`
    (L1149–1156).
  - Named lot whose `fruitSaleBasis` was relabelled → `INSTANT_SALE_ONLY`
    (L1157–1160, `isFruitInstantSaleBasis` L316–326).
  - Refused grade (`sample`) → `QUALITY_REFUSED` (L1161–1166).
  - `lienSaleGuard(applications, lot.id)` not allowed →
    `SALE_REQUIRES_LIEN_RELEASE` (L1167–1171).
  - Price = `Math.round(lot.valueCents / lot.quantity)`; non-safe/≤0 →
    `INVALID_SALE` (L1172–1175).
  - Revenue = `lot.valueCents`; one ledger post `cash` debit / `crop_sales`
    credit (L1178–1205); inventory consumed via
    `consumeInventoryQuantity` (L1207–1214); cash recomputed (L1215–1219).
- **Lien gate:** `lienSaleGuard` (`src/farmbench/engine/lender.ts` L912–917) →
  `lienSaleDecision` (L924–939) → `pledgedSaleAllowed`; unpledged lots pass.
- **Other outlets:**
  - `sell_direct` / `sell_spot` need a catalog/market quote; `apple` has none
    (`CROP_IDS` L44–62), so both return `INVALID_SALE` — e.g.
    `markets-tool-sell-spot.ts` L266–281 and `market-channels.ts` L1249–1262.
    An outlet cannot price a fruit lot from a caller label.
  - Refused fruit lots reaching forced sale, donation or processing are routed
    to the single paid disposal `disposePerennialFruitLot`
    (`market-channels.ts` L244–252, `community.ts` L244–252,
    `value-added-processing.ts` L55–64; engine L1256–1322) — a 2,500¢
    `losses`/`cash` posting, not revenue. A pledged refused lot is refused
    before disposal (`market-channels.ts` L730–760).
  - Lien checks remain on the generic outlets through
    `lienSaleStatusForLot`/shared lot settlement guards.
- **Caller pricing:** no sale tool accepts a price arg for a fruit lot;
  `sell_perennial_fruit` has no price/grade property in its handler surface.
  Therefore a caller-supplied price is not reachable. No mint path found.

## Evidence matrix

| Claim | Source | Evidence |
|---|---|---|
| Book-value pricing only | `perennial-blocks.ts` L1172–1175 | source-verified |
| One cash/crop_sales posting + inventory consume | L1178–1219 | source-verified |
| Lien gate + correct code | L1167–1171; `lender.ts` L912–939 | source-verified |
| Refused grade blocked | L1161–1166 | source-verified |
| Instant-sale relabel blocked | L307–326, L1157–1160 | source-verified |
| No alternate spot/direct quote for `apple` | `CROP_IDS`; spot L266–281; channels L1249–1262 | source-verified |
| Refused lot disposal is paid, no revenue | `disposePerennialFruitLot` L1256–1322; outlet callers | source-verified |
| Refused lot pledged check before disposal | `market-channels.ts` L730–760 | source-verified |

## Gate checklist

- Exposed: PASS (single entry, M/A/E).
- Reachable: PASS (lot must exist in inventory).
- Executed: PASS.
- Effective: PASS — grade and lien gates same across outlets; no caller price.
- Settled: PASS — single posting, lot consumed.
- Recoverable: PASS — refusal codes specific; refused lot can be disposed at a
  known flat cost.

## Outcome

**Functional**. No money-mint or bypass path found. Low schema parity issue
recorded in FY-APP-03.

Evidence class: `source-verified`. Runtime: not re-probed.

