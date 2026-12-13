# Verification - 38 direct-channel farmer

## Method

- Source-only audit of the direct/CSA/food-hub sale path. Runtime behavior was
  **not re-probed**: no dispatcher probe, no seeded 365-day run, no live model
  provider. This is required by the batch rules (`prompt_results/_rerun/RULES.md`).
- Read the design docs: `README.md`, `lat.md/marketing-channels.md`
  (Direct channels), `lat.md/compliance-trade.md`,
  `lat.md/community-welfare.md` (counterparty reputation context), plus the
  catalog/schema docs where referenced.
- Traced the live caller chain for every named helper:
  - `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:465`)
    -> `directSalePriceCents` (`:1189`) -> `directPremiumPct`
    (`src/farmbench/engine/direct-channels.ts:92`).
  - `sell_direct` -> `directCapacityRemaining` (`:945`, `:954`, `:1142`, `:1373`).
  - `sell_direct` -> `directLabourCostCents` (`:978`, `:1245`) -> ledger
    (`:1062`, `:1279`).
  - `sell_direct` -> `directDeliveryOutcome` (`:937`) -> `directStandingDelta`
    (`:1091`, `:1308`) -> `counterpartyStanding` (`:1113`, `:1330`).
  - `get_market_channels` (`src/farmbench/tools/registry/quotes.ts:280`) ->
    `directSalesCounterKey` (`:306`).
- Every finding in `findings-and-fixes.md` cites a file/symbol pair and, where
  relevant, its live-caller chain.

## Environment

- No Input/output error (EIO) was encountered on any path in this prompt.
- No source, test, catalog, configuration or `lat.md/` file was modified.

## Evidence limits

- Cannot confirm real 365-day cash/NAV totals without a seeded run; the
  settlement claims are source-derived only.
- The `schedule_delivery` -> direct-channel miss path is inferred from
  `canonicalDeliveryDest` (`src/farmbench/tools/registry/logistics.ts:244`)
  returning unknown destinations unchanged; it was not executed.
