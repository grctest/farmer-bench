# Stage 09 — When to sell and price by grade; unsellable and low-grade fish

## Verdict

**Partially functional.** The sole fish outlet prices from persisted grade,
weight and catalog price (500¢/lb × 1.1/1.0/0.85) and ignores caller price;
grade C is saleable at 0.85, and a repeated sale cannot double-count the same
lot. However, unsound fish has no disposal path and one blocked lot blocks the
whole fish sale (F-06); the catalog doc claiming grade C is blocked is stale
(F-12).

## Evidence matrix

| Stage requirement | Public tool / action & schema | Registration & availability | Handler | Mutation | Settlement | Persisted state | Observation | Ledger / NAV | Exact symbol |
|---|---|---|---|---|---|---|---|---|---|
| 500¢/lb × grade multiplier | `sell_fish` `quantityLb` | order 152, markets, M/A/E; sole fish outlet | `sellFish` | Reads fish lots (`productId='fish'`, `unit='lb'`) | `gradedQuote = round(500 × lot-grade multiplier)`; `settledLotPriceCents` with neutral grade + market quote; `min(book, quote)` | inventory quantity/value decremented | status publishes `gradeMultipliers` | cash debit / `livestock_sales` credit | `src/farmbench/engine/animal-enterprises.ts#sellFish`, `fishProvisionalPrice`, `FISH_GRADE_MULTIPLIER` |
| Persisted grade/weight, no caller override | `sell_fish` | — | — | `quantityLb` only; ignores `price`, `priceCentsPerBu`, `buyer` | grade from `lot.grade`; per-lb from `lot.valueCents/lot.quantity`; quote from catalog × persisted grade | — | — | — | `sellFish` |
| Grade C fallback | `sell_fish` | — | `FISH_GRADE_MULTIPLIER['C'] = 0.85` | price 0.85 × 500 = 425¢/lb; no refusal | `UNSOUND_LOT_GRADES` does not include `'C'` | lot remains saleable | `fishOutletRefusalAlerts` returns no alert for clean C | cash | `sellFish`, `FISH_GRADE_MULTIPLIER`, `UNSOUND_LOT_GRADES` |
| Unsellable fish hard stop | `sell_fish` | — | `fishLotConsumptionBlock` (shared `lotConsumptionBlock`, traceability false) | unsound/quarantined/held/refusal lot returns `UNSOUND_LOT`/`RESIDUE_HOLD_ACTIVE`; no cash | no state change | — | `fishOutletRefusalAlerts` names lot/code | — | `fishLotConsumptionBlock` |
| Dead fish refusal | `sell_fish` | — | if any fish lot has `grade:'dead'` or quantity ≤0 → `DEAD_FISH_NOT_SALEABLE` | no state change | — | — | — | — | `sellFish` |
| Same lot not sold twice | `sell_fish` | — | loops lots, decrements or splices inventory; quantity > available returns `INSUFFICIENT_INVENTORY` | inventory mutation | — | invariants validate non-negative inventory | — | — | `sellFish` |
| Other outlets do not bypass | `sell_product`, `sell_spot`, `sell_direct`, `trade_with_neighbour` | — | `fish` is not a catalog product; `sell_product` redirects harvest lots; direct channels do not list `fish`; neighbour trade requires a catalog product | no fish sale | — | — | `get_fish_pond_status` says sole outlet | — | `src/farmbench/tools/registry/markets.ts`, `market-channels.ts`, `community.ts` |
| Lien gate | `sell_fish` | — | `fishLienSaleGuard` checks every fish lot against pledged collateral | `SALE_REQUIRES_LIEN_RELEASE` before sale | — | — | enabling `release_lien` | — | `src/farmbench/engine/lender.ts#fishLienSaleGuard` |
| Grade multiplier once | — | — | value already includes multiplier at harvest; sale quote uses the same persisted grade and `settledLotPriceCents` grade `'US No. 1'` (neutral 1.0) | no double multiplier | — | — | — | — | `harvestFishPond`, `sellFish`, `settledLotPriceCents` |

## Trace

1. `sellFish` refuses non-positive/non-integer quantities. It filters fish lots
   by `productId='fish'` and `unit='lb'`.
2. `fishLienSaleGuard` checks the lots; any lien block returns
   `SALE_REQUIRES_LIEN_RELEASE`.
3. If any fish lot has `grade:'dead'` or zero quantity, the whole sale returns
   `DEAD_FISH_NOT_SALEABLE` (F-06).
4. For each lot it computes `perLb = lot.valueCents / lot.quantity` and
   `gradedQuoteCents = round(fishProvisionalPrice() × FISH_GRADE_MULTIPLIER[lot.grade])`.
   `settledLotPriceCents` is called with `grade: 'US No. 1'` so the 1.1/1.0/0.85
   multiplier is applied once (the lot's harvest value already includes it,
   and the payable is the lower of book and quote).
5. Revenue is posted once to `cash` / `livestock_sales`; the lot is removed or
   reduced. A second sale cannot reuse the same pound.
6. `fishProvisionalPrice()` resolves `PROVISIONAL_REGISTER`'s
   `fish-cents-per-lb` row (500) as `source: 'catalog'`, with the fallback
   `FISH_CENTS_PER_LB = 500` only when the row is absent/invalid.

## Gaps

- **F-06 (Medium)** — no disposal/recovery path for unsound fish; one blocked
  lot blocks all fish sale and the dead-lot branch is all-or-nothing.
- **F-12 (Low)** — `lat.md/livestock-systems.md` still says `fishLotConsumptionBlock`
  "blocks grade-C lots"; current source and tests say grade C sells at 0.85.
- No buyer/channel choice exists for fish (`sell_fish` is the only outlet), so
  there is no "every outlet" divergence; no alternative price can be negotiated.
- `sell_fish` is not season-gated (necessary to sell stored fish).
