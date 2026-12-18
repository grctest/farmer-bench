# Stage 8 — Sale and outlet gates

**Verdict: not reachable in 365 days; sale mechanics fully implemented for multi-year.**
Evidence class: `source-verified`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `sell_perennial_fruit` registered once (order 150.55, domain `field_work`, phase `M/A/E`). |
| Reachable | Pass (guarded) | Requires a harvested fruit lot; impossible for peach inside one 365-day run. |
| Executed | Pass | Handler resolves `lotId`/`lot_id`, delegates to `sellPerennialFruitLot`. |
| Effective | Pass | Revenue is recorded book value; no external quote or caller price enters. |
| Observable | Pass | Result discloses `priceCentsPerUnit`, `revenueCents`, grade, sale basis. |
| Settled | Pass | One balanced `cash`/`crop_sales` posting; inventory consumed once. |
| Repeatable | Pass | Second sale → `NO_SUCH_LOT`; grade refusal and lien refusal leave state/cash untouched. |

## Complete trace

- **Tool:** `sell_perennial_fruit` (`tools/registry/perennial-blocks.ts:422–440`). No
  hand-written inputSchema; provider schema is generated from
  `fallbackArgKeysFor` + `COMMON_TOOL_ARG_KEYS`, which includes `lotId`/`lot_id`.
  Minor schema gap tracked as PP-03 in `findings-and-fixes.md`.
- **Engine:** `sellPerennialFruitLot` (`engine/perennial-blocks.ts:1125–1248`):
  - Bunch-only fruit refusal via `bushelOnlyLotBlock(lot)` → `FLOWER_BUNCH_ONLY`
    (1161–1163).
  - Unknown lot / non-perennial product / non-positive quantity → `NO_SUCH_LOT`
    (1164–1170).
  - Instant-sale assertion: `isFruitInstantSaleBasis(lot)` (323–328) rejects a relabelled
    cooled lot with `INSTANT_SALE_ONLY` (1173–1175).
  - Grade gate: `FRUIT_REFUSED_GRADES = ['sample']` (295) → `QUALITY_REFUSED` (1179–1181).
  - Lien gate: `lienSaleGuard(state.programsState?.applications ?? [], lot.id)`
    (1182–1185) → `SALE_REQUIRES_LIEN_RELEASE`.
  - `priceCentsPerUnit = round(lot.valueCents / lot.quantity)` (1186); validated as a
    positive safe integer. `revenueCents = lot.valueCents` (1194) — no caller quote and no
    rounding leakage between price readout and cash.
  - One ledger posting: debit `cash`, credit `crop_sales` (1198–1210); inventory consumed
    through `consumeInventoryQuantity` (1216–1220); cash derived from ledger (1223).
- **Shared authority:** `lienSaleGuard` (`engine/lender.ts:844–849`) delegates to
  `lienSaleDecision` (856–870), the same decision used by `lienSaleStatusForLot` (893–914),
  so the reported lot badge and the refusal cannot disagree; enabling tool advances from
  `pay_off_lien` to `release_lien`.
- **Other outlets:** the direct/forced-sale path checks `isPerennialCropId` +
  `FRUIT_REFUSED_GRADES`, routes refused fruit through `disposePerennialFruitLot`
  (paid `losses`/`cash`, no mint), and applies `lienSaleStatusForLot` before disposal
  (`tools/registry/market-channels.ts:209–260, 704–739`). `sell_spot` has no authoritative
  quote for `peach` (`marketPrice` returns 0 for unknown crop; `markets.ts:645–646`) and
  `sellSpotLot` refuses to settle a caller price (`markets.ts:1027–1039`). Grain/elevator
  paths refuse the non-bushel `lb` lot via `bushelOnlyLotBlock`. No bypass outlet found.
- **Removal is not a sale outlet for fruit:** `sell_structure` refuses a structure belonging
  to a live block (`tools/registry/structures.ts:51–72`).
- **Evidence class:** source-verified for gates and posting; no runtime probe.
