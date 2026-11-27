# Cash-bid weight-advice farmer — findings and fixes



Ranked by severity; every finding cites a file/symbol with its live-caller chain and positive/negative regression scenarios.



### CB-01 — High — Cash-bid and weight-class advice have no live sale consumer

`cashBidCents` and `weightClassAdvice` are defined only in `market-rhythm.ts:137-167` and are called only by `tools/registry/market-rhythm.ts:55-96` (`manage_markets action=bid/weight`), which returns read-only data with unchanged state. Repository search found no other caller, so no accepted bid ever becomes cash, a receivable or a standing change. The signal layer is advisory-only by construction.

**Fix:** Add an executable sale route that consumes a `signalRef` from `manage_markets action=bid` (or park a limit order at the quoted bid) and settle through `sellSpotLot`/`settleLimitOrdersNight`.

**Positive regression:** A `bid` signal followed by a sell action produces cash and a standing credit at the engine close.

**Negative regression:** A `bid` signal followed by any action leaves cash unchanged; test must fail after fix.

### CB-02 — Low — Stale suspicion: `place_limit_order` has no executor

The prompt suspects intent-only with no executor. `place_limit_order` does park intent with `cashEffectCents:0` (`tools/registry/markets.ts:302-354`), but `settleLimitOrdersNight` is live (`market-system.ts:1252-1399`, called at `:329`) and fills at the engine close through `sellSpotLot`, with rejection and expiry notices. The suspicion is stale.

**Fix:** Update the sales prompt/docs to cite `market-system.ts#settleLimitOrdersNight` beside `place_limit_order`.

**Positive regression:** A resting limit order fills at Night and posts cash.

**Negative regression:** A resting order never fills; test must fail after doc fix.

### CB-03 — Low — Bid seed falls back to the literal `'farmbench'` outside dispatcher context

`tools/registry/market-rhythm.ts:37-38` uses `context.seed ?? 'farmbench'`; a caller invoking the tool without a seeded context gets a different bid stream from the run seed. The dispatcher does pass a seed, so normal runs are safe.

**Fix:** Make the seed mandatory in `manage_markets` context or read it from `state.runConfig`/clock instead of a fallback literal.

**Positive regression:** Two calls with the same run seed produce the same bid regardless of tool-context plumbing.

**Negative regression:** Omitting context changes the bid sequence; test must fail after fix.