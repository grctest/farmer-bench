# Stage 3 — Basis rejection

The agent tries to inject a caller-supplied basis and expects a clear rejection in favour of the engine quote. **Ready:** the lot settlement path ignores caller price, basis and premium and reports them in `ignoredArgs`; `sell_spot` rejects caller prices outright. The residual gap is that a basis argument is not advertised on the ranking/sale schemas, so there is no explicit `CALLER_BASIS_IGNORED` code.

## What works

- `settle_elevator` reads `callerPrice`, `callerBasis`, `callerPremium` (`src/farmbench/tools/registry/logistics.ts:885-887`) but prices from `settledLotPriceCents`/`realizedPriceCentsPerBu` (`:1064-1099`), and returns `ignoredArgs` containing `basisCentsPerBu` and `premiumCentsPerBu` when supplied (`:1307-1311`).
- `sell_spot` rejects caller price aliases with `INVALID_SALE` / `CALLER_PRICING_IGNORED` and `ignoredArgs` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-144`), and quotes through `counterpartySalePriceCents` (`:151-160`).
- `sign_marketing_contract` rejects `price`/`priceCents` and clamps caller basis/floor (`src/farmbench/tools/registry/markets.ts:345-405`; `src/farmbench/engine/marketing-contracts.ts:499-533`).

## What is broken or missing for an AI agent

- `rankHaulDestinations` still accepts a TypeScript-only `overrides` parameter (`logistics.ts:184-194`) that is absent from every tool schema; a caller cannot express a basis injection, so there is no rejection to observe. `settle_elevator`'s `ignoredArgs` is the only feedback. [[lat.md/tool-domains#Schema fallbacks]]

## How to fix

1. Add explicit `basisCentsPerBu`/`premiumCentsPerBu` arguments to the sale/ranking schemas and return `CALLER_BASIS_IGNORED` plus `ignoredArgs`, or remove the override parameter and document basis as catalog-only.
2. Add a test proving a caller basis cannot move cash.

## Evidence

Source-verified: `logistics.ts:184-194,885-887,1064-1099,1307-1311`; `markets-tool-sell-spot.ts:132-160`; `markets.ts:345-405`; `marketing-contracts.ts:499-533`. Fixed-seed probe unavailable (F-08). [[lat.md/tool-catalog#Markets and logistics]]
