# Stage 7 — Caller-price rejection

A forecast price must never become a caller-supplied settlement price. Current source holds: the sale path derives its price from engine state and lot data, and explicit price aliases are rejected or ignored. The only defect is the published schema still advertising the rejected key.

## What works

- `sell_spot` rejects any alias in `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:91-103`) with `INVALID_SALE` / `CALLER_PRICING_IGNORED` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:97-101,132-144`). The quote comes from `counterpartySalePriceCents` (`:150-160`), which is engine state + buyer standing (`src/farmbench/engine/market-system.ts:890-904`).
- `settledLotPriceCents` derives the payable price from lot settled value / grade / market quote and states that no sale caller can set those inputs (`src/farmbench/engine/market-sale-paths.ts:101-153`). [[lat.md/enterprise-economics#Chains and sale paths]]
- `submit_forecast` has no settlement side effect: it writes info state and returns a calibration report only (`src/farmbench/tools/registry/info-economy.ts:1154-1176`). A forecast value cannot be smuggled into a sale price.
- Futures entry/exit marks are engine-derived (`src/farmbench/tools/registry/markets.ts:707-714,841-845`).

## What is broken or missing for an AI agent

- `src/farmbench/tools/input-schema-fallbacks.json` key `tools.sell_spot` lists `priceCents`, which the handler rejects, and shared price keys are merged into all generated schemas (`src/farmbench/tools/input-schema-fallbacks.ts:424-425`). An agent that tries to "price the sale at my forecast" using the advertised key gets `INVALID_SALE` with no accepted-field hint. [[lat.md/tool-domains#Schema fallbacks]]
- The rejection data lists `ignoredArgs` but not `enablingTool` or accepted arguments, so recovery is slower than it needs to be.

## How to fix

Regenerate the fallback JSON so `sell_spot` and other engine-priced tools do not advertise caller price keys; keep the hard rejection and add `acceptedArgs`/`enablingTool:'sell_spot'` to the rejection payload; assert schema/handler parity in a registry test.

## Evidence

- `src/farmbench/engine/markets.ts:91-103`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts:97-101,132-160`; `src/farmbench/engine/market-system.ts:890-904`; `src/farmbench/engine/market-sale-paths.ts:101-153`.
- `src/farmbench/tools/registry/info-economy.ts:1154-1176` (forecast has no settlement effect); `src/farmbench/tools/input-schema-fallbacks.ts:424-425` and committed JSON key `tools.sell_spot`.
- Probe unavailable; source- and artifact-verified.
