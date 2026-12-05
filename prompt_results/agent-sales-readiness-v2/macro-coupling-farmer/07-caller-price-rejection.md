# 07 — Caller-price rejection (prompt §3.7)

Question: is a caller-supplied macro-adjusted price rejected in favour of the
engine quote? **Evidence: source-verified.**

- Purchase: `order_input` handler (`tools/registry/inputs.ts:165-418`) never
  reads a price/move/beta argument; `placeInputOrder`
  (`engine/input-market.ts:578`) takes no price parameter. Price-like keys
  are schema-filtered (`tools/input-schema-fallbacks.ts:325#REJECTED_PRICE_ARG_KEYS`
  from `engine/markets.ts:125#IGNORED_SALE_PRICE_ARGS`; read-only keys at
  `:338`) and closed schemas fail unknown keys at
  `runner/tool-validation.ts:106#validateToolArgs` before invoke
  (`runner/dispatcher.ts:1363`).
- Quote: `get_input_market` (`tools/registry/markets.ts:1683`) ignores `_args`
  entirely and derives `commodityMovePct` from `state.market` (`:1691-1697`);
  a caller `commodityMovePct`/`energyMovePct`/`beta` argument has no reader.
- Diesel: `dieselQuoteCentsPerL` (`engine/machinery.ts:1329`) rebuilds from
  catalog/fallback base + persisted shocks + persisted market; callers pass
  state/catalog only.
- Sale side (where the adjusted cost must be recovered): `sell_spot` rejects
  caller price aliases with `INVALID_SALE`/`CALLER_PRICING_IGNORED`
  (`tools/registry/markets-tool-sell-spot.ts:223-235`); engine backstop caps
  at 2× authoritative quote (`engine/markets.ts:872`). Other outlets
  (`sell_direct`, `settle_elevator`, forwards, futures, specialty,
  processing, negotiation) derive prices from engine state in their handlers
  — none accepts a macro-adjusted caller price (grep: `signalRef` appears
  only in `sell_spot`/`price_hta`, price aliases are rejected or unread).

**Verdict.** Pass. There is no arg-shaped hole through which a caller can
inject a macro move, beta, or unit price on any live purchase or sale path
in this lens. (Engine-direct `sellSpotLot` band caveat: supply-shock audit
F-05-7.)
