# 07 · Caller-price rejection — caller bid price vs engine quote

**Verdict: PASS (threshold semantics are sound); fill-price parity separate (F-01)** `[source-verified]`

- **`sell_spot`:** hard reject — any `IGNORED_SALE_PRICE_ARGS` key ⇒
  `INVALID_SALE`/`CALLER_PRICING_IGNORED`, no cash moves
  (`tools/registry/markets-tool-sell-spot.ts:223-235`; key list
  `engine/markets.ts:125-137`).
- **`place_limit_order`:** `priceCents` is legitimately expressible — the schema
  layer whitelists it as the one price key the handler reads
  (`tools/input-schema-fallbacks.ts:360` `place_limit_order: ['priceCents']`).
  It is stored as `amountCents` (crossing threshold) and the fill executes at
  the engine close (`engine/market-system.ts:1577-1606`): a caller cannot set
  the fill price, only the minimum acceptable close. That is correct limit-order
  semantics — the defect is *which* engine number fills (raw close vs
  grade-adjusted quote), i.e. F-01, not caller forgery.
- **`manage_markets action=bid`:** read-only; there is no price input to reject.
  The risk is inverse — an agent may *believe* `bidCents` is executable. Payload
  poverty (no lot/unit/enablingTool) is F-04.
- **`settle_elevator` / `sell_direct` / specialty / co-op:** caller price keys
  ignored and echoed in `ignoredArgs`; settlement via `settledLotPriceCents`
  (audit 01 stage 07 chain).
- **Engine backstop:** `sellSpotLot` caps passed price at 2× authoritative and
  forces sample-grade lots to the engine quote (`engine/markets.ts:861-879`);
  unpriced crops throw `UNPRICED_CROP` (:867-871). A forged price can therefore
  never exceed 2× the state-derived quote, and at the primary tool boundary it
  is rejected outright.

No caller-price vector found in this lens beyond F-01's internal parity hole.
