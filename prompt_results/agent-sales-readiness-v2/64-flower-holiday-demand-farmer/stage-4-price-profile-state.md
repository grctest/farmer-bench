# Stage 4 — Price profile state

**Stage verdict: works; provenance advisory.** **Evidence: source-verified.**

Intent: `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1`; fixed seed 1.
- Observed ledger delta: none obtained (Bun absent); committed proxy delta 4,946c seed 3 is **committed-artifact** and reports no provenance.
- Source symbols inspected: `engine/markets.ts#createMarketState` (`:376-408`, loads supplied catalog base prices at `:383-398`), `#DEFAULT_PRICE_PROFILES` (`:247`), `#BASE_PRICES_CENTS` (`:194-200`), `#MARKET_BASE_PRICE_FALLBACK_PROVENANCE` (`:359-366`), `#marketPriceProvenance` (`:422-430`, zero callers — F-01).

Base prices can come from catalog state, but peak days/volatility remain literals and the provenance helper is read-only (F-01, F-02).
