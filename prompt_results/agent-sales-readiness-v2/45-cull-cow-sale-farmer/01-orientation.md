# Stage 1 - Orientation

Does `buildObservation` surface herd animals, cull eligibility and any cull
price before a sale?

## What works

- The sales observation slice lists non-prime herds (up to `SALES_SLICE_LIMIT`)
  with `cullClass`, `monthsLate`, `reason`, `readQuoteCentsPerHead` and
  `enablingTool: 'manage_livestock action:sell'`
  (`src/farmbench/engine/observe-views.ts:1120-1155`).
- The quote is built from the same `defaultCullPriceCentsPerHead` and
  `cullPriceCurve` helpers the sale uses (`observe-views.ts:1135-1147`;
  `src/farmbench/engine/livestock-breeding.ts:148`; `src/farmbench/engine/livestock-ration.ts:1439`).
- Herd status (head, species, weight, condition, welfare, disease, treatments)
  is readable through `manage_livestock action=inspect`
  (`src/farmbench/tools/livestock/registry-livestock.ts`).

## What is broken or missing

- **The observation quote is not the settlement quote.** It omits the welfare
  premium, procedure multiplier and spent-hen catalog floor that
  `sellLivestock` applies (`registry-livestock.ts:2775-2810`), so the number
  shown can differ from the cash paid.
- **No standstill/quarantine/withdrawal state** is shown per herd, though it
  blocks the sale (`src/farmbench/engine/livestock-sale-gate.ts:653-700`).
- **Only the `sell` outlet is advertised.** The separate `cull_livestock` tool
  (`src/farmbench/tools/registry/animal-care.ts:960`) is a second cull path
  with a different price and no mention in observation.
- **No individual-animal cull eligibility**; the slice is herd-level only.
- **`get_auction_quote` prices livestock from a generic default**
  (`src/farmbench/tools/registry/quotes.ts:585-597`), not the herd's cull class
  or the observation quote.

## How to fix

1. Build the observation quote through the same function `sellLivestock` uses.
2. Add per-herd gate state with the blocking code and enabling tool.
3. List both cull outlets (or retire one) with their prices.
4. Add per-animal eligibility when `animalIds` are supported.
