# Stage 7 — Caller-price rejection

A noisy advice value must never be injected as a sale price. Current source holds: the sale path is engine-priced and caller price aliases are rejected. The only defect is the generated schema advertising the rejected key — especially tempting for this persona.

## What works

- `sell_spot` rejects `priceCents`, `price`, `premiumCents`, `markCents` and other aliases listed in `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:91-103`) with `INVALID_SALE` / `CALLER_PRICING_IGNORED` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:97-101,132-144`).
- The payable quote comes from the engine close plus buyer reputation (`markets-tool-sell-spot.ts:150-160`; `src/farmbench/engine/market-system.ts:890-904`), and lot settlement uses `settledLotPriceCents` with engine/lot inputs (`src/farmbench/engine/market-sale-paths.ts:101-153`). [[lat.md/events-markets#Markets and prices]]
- Advice reads never post a sale or price; their only ledger movement is the `professional_fees`/`cash` charge (`src/farmbench/tools/registry/info-advice.ts:205-224`).

## What is broken or missing for an AI agent

- `src/farmbench/tools/input-schema-fallbacks.json` key `tools.sell_spot` lists `priceCents` and shared price keys are merged into every generated schema (`src/farmbench/tools/input-schema-fallbacks.ts:424-425`). An agent following the published schema to "sell at my advice price" gets a rejection, not a sale. [[lat.md/tool-domains#Schema fallbacks]]
- The rejection payload lists `ignoredArgs` but no accepted fields or `enablingTool`, so recovery is slow.

## How to fix

Regenerate the fallback JSON without price keys for engine-priced tools; keep the hard handler rejection and add `acceptedArgs`/`enablingTool:'sell_spot'` to the rejection data; assert schema/handler parity in a registry test.

## Evidence

- `src/farmbench/engine/markets.ts:91-103`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts:97-101,132-160`; `src/farmbench/engine/market-system.ts:890-904`; `src/farmbench/engine/market-sale-paths.ts:101-153`; `src/farmbench/tools/registry/info-advice.ts:205-224`.
- `src/farmbench/tools/input-schema-fallbacks.ts:424-425` and committed JSON key `tools.sell_spot` (parsed).
- Probe unavailable; source- and artifact-verified.
