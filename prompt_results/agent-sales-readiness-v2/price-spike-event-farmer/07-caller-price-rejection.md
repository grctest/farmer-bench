# 07 · Caller-price rejection — caller spike price vs engine quote

**Verdict: PASS** `[source-verified]`

- `sell_spot`: any `IGNORED_SALE_PRICE_ARGS` key (`priceCents`, `salePriceCents`,
  `markCents`, … `engine/markets.ts:125-137`) ⇒ `INVALID_SALE` /
  `CALLER_PRICING_IGNORED` before cash moves, attempted field echoed
  (`tools/registry/markets-tool-sell-spot.ts:223-235`). An agent cannot sell at a
  self-declared "spike price" — only the persisted bumped close settles.
- Engine backstop in `sellSpotLot`: passed price >2× authoritative (grade +
  standing + book, `spotQuoteForLot`) or sample-grade ⇒ settles at authoritative
  (`engine/markets.ts:861-879`); unpriced crop ⇒ `UNPRICED_CROP` throw (:867-871).
  A forged 10× spike price therefore settles at the engine quote, not the forgery.
- `place_limit_order`: caller `priceCents` is only the crossing threshold
  (whitelisted in `tools/input-schema-fallbacks.ts:360`); fill price is the
  engine Night close (`engine/market-system.ts:1579-1642`) — modulo F-01 parity
  (raw vs grade-adjusted), which is an engine-internal choice, not caller input.
- `settle_elevator`: caller `priceCentsPerBu/basis/premium` explicitly ignored
  for lot settlement (`tools/registry/logistics.ts:1541-1549`), ticket reconciled
  to posted cash or the call fails closed (`:1920-1929`).
- Futures entry/exit: engine term-structure/--mark quotes only
  (`tools/registry/markets.ts:959-966,1092-1097`); caller price keys unread.
- Forging the *event* itself: events enter state only via `createEventSystem`
  rolls, `armCatalogEvent`/`arm_seed` tool paths and disaster campaigns
  (`engine/events.ts:599-728,747-915`) — no sale tool accepts an event or
  multiplier argument (grep: `spikeMultiplier` written once,
  `market-system.ts:380`; never read from args).
