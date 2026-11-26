# Stage 8 — Sale and outlet gates (`apple`)

**Stage verdict: Not functional.** The advertised sale path cannot settle for any orchard fruit id.

## Evidence matrix

| Claim | Class | Source symbol / location | Result |
|---|---|---|---|
| `sellPerennialFruitLot` derives price from `round(lot.valueCents / lot.quantity)` | S | `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot:540` | pass |
| No caller-supplied price argument in the sale handler | S | `src/farmbench/tools/registry/perennial-blocks.ts:190–197` (only `lotId`/`lot_id`) | pass |
| `lienSaleGuard` enforced with `SALE_REQUIRES_LIEN_RELEASE` | S | `src/farmbench/engine/perennial-blocks.ts:536–539`; `src/farmbench/engine/lender.ts#lienSaleGuard:650` | pass |
| Sale actually posts cash | S → **fail** | `sellPerennialFruitLot:544` calls `sellSpotLot`; `src/farmbench/engine/markets.ts#sellSpotLot:696–701` requires `spotQuoteForLot.priceCentsPerUnit > 0`; `#spotQuoteForLot:599–613` returns 0 when `marketPrice` is 0 | **fail P-01** |
| Orchard ids have an authoritative market quote | S | `src/farmbench/engine/markets.ts#marketPrice:445–447`, `#DEFAULT_PRICE_PROFILES:184–279`, `#marketCrop:525`; no apple/grape/peach/cherry/strawberry key; `src/farmbench/catalog/data/markets/markets.json` has none | **fail P-01** |
| Other outlets enforce the same grade and lien gates | S | `sell_spot` rejects unquoted crops (`registry/markets-tool-sell-spot.ts:189–199`); `sell_bulk_lot` requires `unit === 'kg'` and a catalog feed product (`registry/manure.ts:48–75`); `sell_product` redirects crop lots (`registry/markets.ts:658–675`) | pass (no bypass) |
| Failure is a typed rejection, not a harness crash | S | thrown `ToolInputError` → `classifyToolError` → `VALIDATION_ERROR`, `harness:false` (`src/farmbench/tools/tool-codes.ts:784–797`; `dispatcher.ts:1412–1429`) | pass (non-destructive) |

## Full trace

- **Tool/action** — `sell_perennial_fruit` (order 150.55, `field_work`, `M/A/E`), `lotId|lot_id`; `harvestBlock` advertises it as `saleRedirect`.
- **Registration/availability** — one registry entry; no lien/certification prerequisite in `availableToolsForState`; lot existence and lien release checked in the engine.
- **Handler** — `registry/perennial-blocks.ts:190–197` calls `sellPerennialFruitLot` and returns the original state on rejection.
- **Engine mutation** — `sellPerennialFruitLot` finds the lot, checks `isPerennialCropId(lot.productId)` and positive quantity, checks the lien, computes an integer unit price, then delegates to `sellSpotLot`. Since `spotQuoteForLot` finds no market price for `apple`, `sellSpotLot` throws before any ledger posting or inventory consumption. No cash or receivables post; the lot remains intact.
- **Scheduler/Night** — none; sale is synchronous.
- **Observation** — the tool description claims fruit ids have no external quote and the lot value is authoritative (`registry/perennial-blocks.ts:189`), which contradicts the `sellSpotLot` quote requirement.
- **Ledger/NAV** — intended `cash` debit / `crop_sales` credit never occurs; inventory lot stays in NAV at its book value.
- **Invariants** — no state change, so invariants hold trivially.

This is a source-verified impossibility, not a runtime claim: a class of lot that is deliberately outside the market catalog is routed through a sale primitive that refuses unquoted products. Fix P-01 is required before any fruit revenue can be claimed.
