# Stage 9 - Sale, price by grade, unsellable fish

## Verdict

**Partially functional.** `sell_fish` is the sole lawful outlet; it consumes the persisted lot grade and pays `min(book per-lb, 500c * grade multiplier)`, so A and B reach cash and no caller can override price or grade. Grade C cannot be sold at all and has no diversion (FP-06); the lot also lacks a catalog product identity and one unsound lot blocks a whole sale (FP-13, FP-14).

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Exposed | `sell_fish` tool (152, domain `markets`), `quantityLb` only | `crop-animal-expansion.ts` | source-verified |
| Reachable | Needs integer `quantityLb > 0` no greater than available fish lb; a lien guard can refuse with `SALE_REQUIRES_LIEN_RELEASE` | `sellFish`, `fishLienSaleGuard` | source-verified |
| Executed | Iterates fish lots, consumes/decrements them, posts `cash` debit / `livestock_sales` credit for revenue | `sellFish` | source-verified |
| Price | `perLb = lot.valueCents/quantity`; market quote = `500 * FISH_GRADE_MULTIPLIER[lot.grade]`; settled = `min(perLb, quote)`; no caller price accepted | `sellFish`, `settledLotPriceCents` | source-verified |
| Grade reach | A lot: 550c/lb, B lot: 500c/lb. C lot: refused before pricing | `fishLotConsumptionBlock` | source-verified |
| **C dead end** | `fishLotConsumptionBlock` returns `UNSOUND_LOT` for grade C; no other outlet consumes `fish`; the 0.85 multiplier is never paid | `fishLotConsumptionBlock`, `sellFish` | source-verified (FP-06) |
| **Lot identity** | There is no `fish` product in the product catalog; the lot (`productId: fish`, unit `lb`) is understood only by `sell_fish`, the lien guard and alerts | `src/farmbench/catalog/data/products/*`, `sellFish` | source-verified (FP-13) |
| **Whole-sale refusal** | If any fish lot is grade C/dead, the request is refused even when the requested pounds could come from a sound lot (the loop blocks on the first unsound lot it reaches) | `sellFish` | source-verified (FP-14) |
| No cash mint | Dead or unsound lots pay zero; quantity is bounded by real lots; revenue is integer cents | `sellFish` | source-verified |
| Durable | Lot removal/decrement and ledger posting are in one state transition; a repeated call sees the reduced inventory | `sellFish` | source-verified |

## Trace

The A/B path is sound: harvest stamped `value = lb * 500 * multiplier`, and sale pays the minimum of that book value and the grade-adjusted market quote, which for an untouched lot is the same number. That means the grade premium/discount is realized exactly once, at harvest, and carried to cash. The C path is the "unsellable" case the prompt asks to explain: it is a hard refusal, not a discounted sale, and there is no diversion, no compost/render, and no way to clear the lot. A full pond of C fish is therefore stranded inventory, not a cash loss - but also not recoverable.

## Findings

- **FP-06 (High)** - C-grade fish unsellable/undisposable.
- **FP-13 (Low)** - no catalog product identity for `fish`.
- **FP-14 (Low)** - one unsound lot refuses the entire sale request.
