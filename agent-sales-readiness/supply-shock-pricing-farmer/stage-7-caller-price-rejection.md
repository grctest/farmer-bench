# Stage 7 — Caller-price rejection

The question is whether a caller-supplied "shocked" price can override the engine quote and mint or inflate a sale. On the **sale** side this is genuinely fixed: caller price marks are rejected and settlement resolves the lot's authoritative value, which pays cash/receivables and updates buyer standing. On the **input/quote** side the read tool still computes from caller arguments, but it is notice-only and cannot move money. This is the one stage that is largely sound, with an orientation caveat.

## What works

- `sell_spot` rejects caller-supplied `priceCents` with `INVALID_SALE` (`src/farmbench/tools/registry/markets.ts:187-195`) and prices from the engine quote; a seed-1 probe with an absurd caller price settled identically to no price (`agent-readiness-v3/crops-only-farmer/findings-and-fixes.md:69`; `agent-readiness-v3/drydown-moisture-farmer/stage-7-profit.md:10`).
- Settled value reaches cash: `sellSpotLot` posts cash/receivables plus `crop_sales` (`src/farmbench/engine/markets.ts:445-484`) and `recordSaleReputation` adjusts buyer standing (`src/farmbench/engine/reputation.ts:154-160`); [[lat.md/events-markets#Markets and prices]], [[lat.md/finance#Ledger]].
- Grade/drying/moisture adjustments are computed from the lot's own value, not caller marks: `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:104-172`), `gradeDiscountFromPriceCents` ([[lat.md/marketing-channels#Elevator and freight]]). [[lat.md/enterprise-economics#Chains and sale paths]] explicitly states caller-supplied prices cannot override them.
- `sellLivestockProduct` and specialty/elevator paths also ignore caller price arguments (`agent-readiness-v3/food-safety-traceability-farmer/stage-5-sale-gates.md:16`; `agent-readiness-v3/identity-preserved-contract-grain-farmer/stage-6-settlement.md:9`).

## What is broken or missing for an AI agent

- **`get_input_market` still trusts caller price.** The handler at `src/farmbench/tools/registry/markets.ts:1620` accepts `unitPriceCents` and returns computed `available`/`discountCents` with no state read (`agent-readiness-v3/input-bulk-buyer-farmer/findings-and-fixes.md:15-19` F-01). It cannot mint cash, but a caller-supplied "shocked" price is echoed back as if it were an observation — exactly the wrong orientation signal for this persona.
- **F-11 — fallback-schema surface is unverified for this lens.** [[lat.md/tool-domains#Schema fallbacks]] documents that `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema` exposes handler arguments for high-traffic tools, and a sibling audit found the advertised schema wrongly includes a rejected price argument for `sell_spot` (`input-schema-fallbacks.ts:115`, per `agent-sales-readiness/price-spike-event-farmer/README.md:26`). Direct verification is impossible here (EIO, F-10), so whether `priceCents` is advertised for `sell_spot` or whether `get_supply_shocks` `category` is exposed remains an open item, not a confirmed pass.
- No shock-derived price is available for a caller to attempt to spoof in `standard` (F-01), so the anti-mint guards are currently protecting a quote the persona never gets to see shocked.

## How to fix

1. Keep the sale-side `INVALID_SALE` price-arg rejection and the `settledLotPriceCents` path unchanged; add a regression that a fabricated "shock-adjusted" `priceCents` cannot change cash (`agent-readiness-v3/drydown-moisture-farmer/stage-7-profit.md:10`).
2. Rewrite `get_input_market` (`markets.ts:1620`) to derive quotes from catalog + state and report any ignored caller price in `ignoredArgs`, so orientation cannot be spoofed (`agent-readiness-v3/input-bulk-buyer-farmer/findings-and-fixes.md:19`).
3. Audit `src/farmbench/tools/input-schema-fallbacks.ts` once readable: remove rejected price keys from advertised properties, add `category`/`productId`/`quantity` for shock reads and orders, and snapshot-test the schema (`[[lat.md/tool-domains#Schema fallbacks]]`).

## Evidence

Committed source-verified artifacts: `agent-readiness-v3/crops-only-farmer/findings-and-fixes.md:69`; `agent-readiness-v3/drydown-moisture-farmer/stage-7-profit.md:10`; `agent-readiness-v3/elevator-matrix-farmer/stage-4-settlement.md:14`; `agent-readiness-v3/food-safety-traceability-farmer/stage-5-sale-gates.md:16`; `agent-readiness-v3/identity-preserved-contract-grain-farmer/stage-6-settlement.md:9`; `agent-readiness-v3/input-bulk-buyer-farmer/findings-and-fixes.md:15-19`; `agent-sales-readiness/price-spike-event-farmer/README.md:26`; `lat.md/enterprise-economics.md:29`; `lat.md/tool-domains.md:31-35`. Source symbols: `markets.ts#sell_spot:187-195,#get_input_market:1620`; `markets.ts#sellSpotLot:445-484`; `market-sale-paths.ts#settledLotPriceCents:104-172`; `reputation.ts#recordSaleReputation:154-160`. Runtime seeded probe unavailable (environment EIO), see folder README.
