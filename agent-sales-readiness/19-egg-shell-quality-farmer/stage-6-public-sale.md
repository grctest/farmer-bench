# Stage 6 — Public sale

The public sale surface is healthy for eggs. `sell_product` is registered and dispatched to the real livestock settlement handler, `sell_direct` reuses the same path with a channel premium, and caller-supplied prices are rejected before any quote is computed. The engine-derived catalog quote (with shell/welfare/grade multipliers) is the only price that reaches the ledger.

## What works

- `sell_product` is registered at `src/farmbench/tools/registry/markets.ts:1031-1039` for phases M/A/E and dispatched to `sellLivestockProduct` at `:1117-1123`. Crop products are redirected to `sell_spot`/`settle_elevator` (`:1079-1105`), so eggs resolve unambiguously to the livestock handler. [[lat.md/tool-catalog#Markets and logistics]]
- `sell_product` is gated on a herd existing (`src/farmbench/tools/registry.ts:461-471`, `LIVESTOCK_ONLY_TOOLS`), and its fallback schema exposes `product`, `qty`, `quantity`, `channel`, `lot_id`, `herd_id` among other keys (parsed from `src/farmbench/tools/input-schema-fallbacks.json`), so a provider-driven agent can actually supply the args. [[lat.md/tool-domains#Schema fallbacks]]
- `sellLivestockProduct` rejects any of `PRODUCT_PRICE_ARGS` — `price`, `priceCents`, `price_cents`, `priceCentsPerUnit`, `pricePerUnit`, `unitPriceCents`, `pricePerKg`, `priceCentsPerKg` — with `INVALID_SALE` *before* product lookup or pricing (`src/farmbench/tools/livestock/registry-livestock-sales.ts:100-110,154-168`). No caller mark can set the egg price.
- `sell_direct` for a livestock product calls the same `sellLivestockProduct` handler (`src/farmbench/tools/registry/market-channels.ts:366-383`) before adding its catalog channel premium (`:389-399`), so quarantine, residue, certification and welfare pricing stay identical. [[lat.md/marketing-channels#Direct channels]]
- Quantity and inventory are enforced: `qty` must be a positive safe integer within available `egg`-unit stock (`registry-livestock-sales.ts:255-265`), and lots are decremented by id with proportional book value (`:612-641`).

## What is broken or missing for an AI agent

- **The quote is opaque to the agent until after the call.** The result contains `priceCentsPerUnit`, `revenueCents`, `productQualityMultiplier`, `eggShellQualityMultiplier` and `welfareMultiplier` (`registry-livestock-sales.ts:687-726`), but no pre-sale quote tool exists for eggs (stage 1). `get_market_prices` returns `state.market`, not the catalog egg price (`src/farmbench/tools/registry/observe.ts:743-752`).
- **The guide/range premium the agent was told to capture is not in the quote** (stages 4–5): the only multipliers applied are certification, welfare, honey gate and `productQualityMultiplier` (`:551-557`), none of which is the published `eggPremiumMultiplier` 1.12 or `RANGE_EGG_PREMIUM_PCT` 0.2.
- **No `enablingTool` for shell improvement.** When shells are poor, the agent gets a low `eggShellQualityMultiplier` only after selling; the shell alert (`src/farmbench/engine/poultry.ts:491-497`) carries no link to `manage_poultry action=molt`, so the feedback loop is manual.
- Caller-priced args are rejected rather than ignored (`registry-livestock-sales.ts:159-168`); an agent that passes `priceCents` because `sell_spot`'s fallback schema exposes it (`input-schema-fallbacks.json`) will get a hard `INVALID_SALE` instead of a quiet engine quote. This is safe but unfriendly.

## How to fix

- Add a `quote_livestock_sale` read tool that runs the same pricing math without mutation and returns every multiplier (including the newly wired guide/range terms), with `enablingTool` hints for `manage_poultry`/`create_housing` when a multiplier is depressed.
- Add `priceCents`/`unitPriceCents` to the documented rejection data with a pointer to the read-only quote tool, so a misinformed agent recovers in one step.
- Keep the hard rejection of caller prices; it is the correct guard against minting and should not be relaxed.

## Evidence

`src/farmbench/tools/registry/markets.ts:1031-1039,1079-1123`; `src/farmbench/tools/registry.ts:461-471`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:100-110,154-168,255-265,612-641,687-726`; `src/farmbench/tools/registry/market-channels.ts:366-399`; `src/farmbench/tools/registry/observe.ts:743-752`; `src/farmbench/engine/poultry.ts:491-497`; fallback keys parsed from `src/farmbench/tools/input-schema-fallbacks.json`. [[lat.md/tool-catalog#Markets and logistics]] [[lat.md/tool-domains#Schema fallbacks]]
