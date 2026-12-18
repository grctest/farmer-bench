# Stage 4 - Grade outcome

**Question:** does `gradeMultiplier` change the young-stock quote, and does it reach settlement?

## What the docs say

- [[enterprise-economics#Chains and sale paths]]: `settledLotPriceCents` makes the engine's graded market quote the authoritative payable price; caller-supplied prices cannot override it.
- [[livestock-systems#Herd-state settlement: grades, slots and tank temperature]]: there is no `A` default and caller-supplied grade or weight is ignored; broilers price through `market-sale-paths.ts#gradeMultiplier`.
- [[marketing-channels#Unit-aware crop sale routing]] and [[compliance-trade#Food safety]]: one canonical grade table shared by every path.

## What the code does

- `GRADE_MULTIPLIERS` is derived from the canonical `GRADE_DISCOUNTS` table; `gradeMultiplier` clamps to `[0.25, 1.5]` (`src/farmbench/engine/market-sale-paths.ts:712-724`, `:744-748`).
- `qualityAdjustedPriceCents` applies the *same* table through `gradeDiscountRate` (`:379-405`).

Live callers of `gradeMultiplier` in this checkout:

| Caller | Path | Settlement? |
|---|---|---|
| `src/farmbench/tools/registry/markets.ts:1693-1713` | `send_to_processing` payout (beef/swine/broiler/sheep) | yes |
| `src/farmbench/tools/registry/markets.ts:1997` | same handler's result readout | readout |
| `src/farmbench/tools/livestock/registry-livestock-depth.ts:410,495,784,897` | sheep auction/processor quotes | yes |
| `src/farmbench/tools/livestock/registry-apiary-harvest.ts:283-308` | honey grade |
| `src/farmbench/tools/registry/animal-care.ts:658`, `src/farmbench/engine/animal-enterprises.ts:286` | wool price |
| `src/farmbench/engine/livestock-processing.ts:1098` | `calfPreSaleQuote` | **no** - quote only |

The young-stock product sale does **not** call `gradeMultiplier`: `sellLivestockProduct` collects the worst lot grade (`src/farmbench/tools/livestock/registry-livestock-sales.ts:653-676`) and passes it to `settledLotPriceCents` (`:677-683`), which prices through `qualityAdjustedPriceCents`. The grade is stamped on the lot at processing by `calfCullGrade` from persisted weight, condition, welfare and marbling EPD (`src/farmbench/tools/registry/animal-care.ts:1360-1400`), so it does reach cash - through a sibling function over the same table, not through `gradeMultiplier`.

`calfPreSaleQuote` is surfaced by `get_herd_status` and the quotes tool (`src/farmbench/tools/registry/foundation.ts:713`, `src/farmbench/tools/registry/quotes.ts:507`), but the live-head sale settles through `cullQuoteForHerd` (`src/farmbench/tools/livestock/registry-livestock.ts:2587-2622`), which uses the cull-class curve and never applies `gradeMultiplier`. The displayed calf quote and the settled live sale are therefore different formulas.

## Assessment

**Works:** the young-stock product grade is state-derived (caller labels are ignored) and is applied to the payable price; a C-grade lot pays 28% less than an A-grade lot at `sell_product`.

**Broken or missing for an AI agent:**
- Three grade authorities for one animal: `gradeMultiplier` (processor/auction/wool/honey and the advisory calf quote), `qualityAdjustedPriceCents` (the inventory product sale) and the cull-class curve (the live sale). The advisory calf quote is the one that prices a grade the live sale ignores (F9).
- The product sale applies one worst-lot grade to the whole sold quantity, so a single poor lot discounts clean lots sold in the same call.
- Young-stock grades are the generic `A/B/C` cull ladder (`calfCullGrade`), and the flat catalog price means a heavier calf earns nothing extra.
