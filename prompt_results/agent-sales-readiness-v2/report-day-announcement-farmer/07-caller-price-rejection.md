# 07 · Caller-price rejection — sell at the post-report engine quote, forged price rejected

**Verdict: PASS at `sell_spot` (hard reject); shared limit parity hole noted** `[source-verified]`

Full outlet-by-outlet evidence is in audit 01 stage 07. Report-specific points:

- `sell_spot` with any `IGNORED_SALE_PRICE_ARGS` key (`engine/markets.ts:125-137`)
  returns `INVALID_SALE`/`CALLER_PRICING_IGNORED` before cash moves
  (`tools/registry/markets-tool-sell-spot.ts:223-235`). An agent cannot sell "at
  the pre-report price" or "at +500c" — the stepped engine close is the only input.
- The post-report close the agent sees (`get_market_prices`, `get_spot_quote`)
  is the same persisted `pricesCents` the next sale and Night marks read — no
  recomputation drift (lat contract, `lat.md/events-markets.md:11-15`).
- `place_limit_order` threshold (`priceCents` → `amountCents`) is the one place a
  caller price-like number is legitimate: it is a crossing threshold only, and
  the fill executes at the engine close in `settleLimitOrdersNight`
  (`engine/market-system.ts:1577-1606`). That executor's raw-close fill price is
  audit 01 F-02 (HIGH, shared) — on a report night the limit outlet captures the
  full step while `sell_spot` is book-capped, widening the parity gap exactly on
  announcement days.
- `sign_marketing_contract` rejects caller `price`/`priceCents` outright
  (`tools/registry/markets.ts:462-472`); forwards price off live spot (:527-528
  in `engine/marketing-contracts.ts`).
- Schema layer whitelists only genuinely-read price keys
  (`tools/input-schema-fallbacks.ts:356-368`).

No report-specific caller-price vector found.
