# Stage 6 - Sale

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tool: `sell_fish` (`src/farmbench/tools/registry/crop-animal-expansion.ts:656-696`).
Engine: `sellFish` (`src/farmbench/engine/animal-enterprises.ts:1553-1651`),
`fishLienSaleGuard` (`src/farmbench/engine/lender.ts:928-948`),
`settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:474-...`).

## Evidence matrix

| Gate | Result | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| Exposed | Pass | exactly one `sell_fish` entry, domain `markets`, phase `M/A/E`; sole fish outlet | `crop-animal-expansion.ts:659-695` | source-verified |
| Exposed | Pass | `sell_product` cannot sell fish: there is no `fish` catalog product row, so the product lookup returns `UNKNOWN_ID`; `sell_spot` has no fish crop/market row | `registry-livestock-sales.ts:532-537`; `catalog/data/products/*.json` (no fish product) | source-verified |
| Reachable | Pass | lien guard over every `fish` lot in inventory: a pledged lot without release returns `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: release_lien` | `lender.ts#fishLienSaleGuard` | source-verified |
| Executed | Pass | integer positive `quantityLb` (`INVALID_QUANTITY`); cannot exceed total fish lb (`INSUFFICIENT_INVENTORY`) | `animal-enterprises.ts:1559-1582` | source-verified |
| Executed | Pass | FIFO draw over fish lots, `take = min(remaining, lot.quantity)`; whole lot removed when fully sold, otherwise quantity and value prorated by the lot's own per-lb value | `animal-enterprises.ts:1583-1627` | source-verified |
| Effective | Pass | each consumed lot prices from its persisted value/grade through `settledLotPriceCents` with the grade-adjusted market quote; payable is `min(book per lb, graded quote)` so a lot's book value cannot exceed the engine quote (AQ-03 note: value is per-lot, not caller-bound) | `animal-enterprises.ts:1595-1619`; `market-sale-paths.ts:559-700` | source-verified |
| Effective | Pass | no caller price argument is read; the market quote is engine-owned | `sellFish` signature (state, quantityLb, clock) | source-verified |
| Effective | Pass | a harvested lot stamped `C` is refused as `UNSOUND_LOT` (enabling `manage_fish_pond`), and a `dead` grade lot refuses as `DEAD_FISH_NOT_SALEABLE` (enabling `harvest_fish_pond`) | `animal-enterprises.ts:1538-1551,1566-1579` | source-verified |
| Executed | Partial | `lotId` is not read at all by the tool or handler; the sale is a quantity draw over all fish lots in inventory order. Prior finding F14-04 is preserved as AQ-03 | `crop-animal-expansion.ts:665-686`; `animal-enterprises.ts:1553-1587` | source-verified |
| Settled | Pass | one ledger entry: `cash` debit / `livestock_sales` credit for the summed revenue; `finance.cashCents` derived from the posted ledger | `animal-enterprises.ts:1629-1648` | source-verified |
| Recoverable | Pass | refusals (lien, quantity, grade, dead) return before any ledger or inventory mutation | `animal-enterprises.ts:1559-1591` | source-verified |
| Observable | Pass | success returns `revenueCents`; refusals return stable codes | `crop-animal-expansion.ts:687-693` | source-verified |
| Durable | Pass | fish lots are ordinary inventory lots counted by NAV at book value; a sold lot is removed or prorated | `src/farmbench/engine/scoring.ts:805-812` | source-verified |
| Economical | Not established | 500 c/lb is provisional (`fish-price-unverified`); no run executed | `animal-enterprises.ts:58-107`; `catalog/provisional.ts:829-832` | source-derived |

## Notes

- A grade-C lot is the only persisting dead end: it cannot be sold at any
  price and no disposal tool accepts fish (AQ-02).
- The lien guard checking every fish lot is stricter than a lot-targeted
  check: a pledged lot blocks the whole sale even if the requested quantity
  would come from an unpledged lot.
- No sale was executed.
