# 07 — Caller-price rejection (prompt §3.7)

Question: is a caller-supplied shocked price rejected in favour of the
engine-derived quote? **Evidence: source-verified (paths read, not probed).**

## Input purchase (`order_input`)

- Registry/schema: `tools/registry/inputs.ts:154#inputsToolEntries`
  (`order_input`, phase `M/A/E`, generated schema via
  `inputActionSchema:56` = `schemaWithExtraArgs` + `READ_ONLY_IGNORED_ARG_KEYS`
  from `tools/input-schema-fallbacks.ts:338`, which includes `priceCents`,
  `price_cents`, `salePriceCents`, `costCents`, …). Provider schemas
  actively *filter out* `REJECTED_PRICE_ARG_KEYS`
  (`input-schema-fallbacks.ts:325,966-984`, built from
  `engine/markets.ts:125#IGNORED_SALE_PRICE_ARGS`).
- Dispatcher: `runner/dispatcher.ts:1363#validateToolArgs`
  (`runner/tool-validation.ts:106`) enforces the closed schema before the
  handler; unknown keys fail `VALIDATION_ERROR` pre-invoke.
- Handler→engine: `inputs.ts:395#placeInputOrder(state, orderedProduct,
  supplier, quantity, …)` — the engine signature
  (`engine/input-market.ts:578`) has **no price parameter at all**; price is
  rebuilt from catalog base × shock multiplier × macro × supplier-shock ×
  standing (`:739-785`). A caller `unitPriceCents` cannot enter settlement;
  at most it is a schema-rejected or ignored key. Caller-stock hardening:
  `supplierStockUnits` is accepted at the tool (`inputs.ts:404`) but
  `placeInputOrder:664-665` records it in `ignoredArgs` and prices from
  persisted stock instead.

## Crop sale (`sell_spot`, the shocked-input → sale junction)

- Handler rejects listed caller-price aliases outright:
  `tools/registry/markets-tool-sell-spot.ts:223-235` →
  `INVALID_SALE` / `CALLER_PRICING_IGNORED` before any cash moves (after
  signal/standing/lien gates, before certification/settlement).
- Engine backstop: `engine/markets.ts:861-879#sellSpotLot` re-derives
  `spotQuoteForLot` and caps any passed price at 2× the authoritative quote
  (sample-grade always settles at the engine quote). All in-tree tool
  callers pass engine-derived prices (`markets-tool-sell-spot.ts:685`),
  so the permissive band is an internal-caller contract, not a tool path.
  Filed as Low hardening F-05-7 (a *lower* caller price within the band
  would settle low if a future direct engine caller forwarded one).

**Verdict.** Pass at the public surface for both purchase and sale: the
shocked price the agent pays is always the engine's; caller marks are
schema-filtered, handler-rejected, or structurally unread.
