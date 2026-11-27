# Stage 4 — Buyer quote

Check: Call `sell_spot`; confirm the engine-derived quote is authoritative and a caller-supplied price is rejected.

**Works (source-verified call chain).** The public tool is `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:99-109`, action `sell_spot`, phase E); `sellSpotToolEntries` is imported and spread into the registry at `src/farmbench/tools/registry/markets.ts:94,217`, so it is exposed and dispatcher-reachable. The base price is engine-derived from `counterpartySalePriceCents(state, elevator, crop)` (`:206-215`) or the catalog base price, never from arguments. Caller price marks are refused before any mutation: `attemptedSpotPriceArgs` (`:91-96`) filters `IGNORED_SALE_PRICE_ARGS` from the input and `:187-199` returns `INVALID_SALE` / `CALLER_PRICING_IGNORED`. The lot's payable price comes from `settledLotPriceCents` (`:522-557`) using that engine price (`:550`, `:554`), buyer reputation and delivery penalty (`:555-556`). `src/farmbench/engine/markets.ts:838-856` independently re-derives `spotQuoteForLot` and forces a sample-grade lot to the authoritative quote; unpriced crops throw `UNPRICED_CROP` (`:844-848`).

## What is broken or missing for an AI agent
 `input-schema-fallbacks.json` still advertises `priceCents` as a closed fallback key for `sell_spot`, so the contract looks caller-priceable until invoke-time rejection; the tool's `data` returns `ignoredArgs` but the schema does not. Certification premium (`:336-346`, `:558-563`) and a bounded advice multiplier (`:565-575`) are applied after the grade floor, so the final unit price can legitimately exceed `gradeAdjustedMarketPriceCents` — an agent comparing the observed `netQuoteCentsPerUnit` to the receipt must read named lines, not assume equality.

## How to fix
 Remove `priceCents` from the published `sell_spot` fallback key set, or document it as an always-ignored key in the tool description; surface `gradeAdjustedMarketPriceCents`, `certificationPremiumPct` and `adviceMultiplier` as separate receipt lines.

## Evidence

Source-verified via the cited file/symbol pairs and live-caller chains. No runtime dispatcher probe was executed for this audit.
