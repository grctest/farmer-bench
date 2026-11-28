# Cash-bid weight-advice farmer — findings and fixes

Ranked by severity; every finding cites a file/symbol with its live-caller chain and positive/negative regression scenarios. Status re-derived from current source.

### CB-01 — High — Cash-bid and weight-class advice have no live sale consumer (STILL OPEN)

`cashBidCents` (`market-rhythm.ts:137-152`) and `weightClassAdvice` (`:155-167`) are called only by `tools/registry/market-rhythm.ts#marketRhythmToolEntries:55-96` (`manage_markets action=bid/weight`), which returns read-only data with unchanged state. Repository search finds no other caller, so no accepted bid or weight signal becomes cash, a receivable or a standing change. `lat.md/events-markets#Market report rhythm` explicitly labels these advisory reads. The docs are honest; the agentic loop is missing.

**Fix:** `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` — add an executable sale route that consumes a `signalRef` from `manage_markets action=bid` (or parks a limit order at the quoted bid) and settles through `sellSpotLot`/`market-system.ts#settleLimitOrdersNight`.

**Positive regression:** A `bid` signal followed by a sell action produces cash and a standing credit at the engine close.

**Negative regression:** A `bid` signal followed by any action leaves cash unchanged; test must fail after the fix.

### CB-03 — Low — Bid seed falls back to the literal `'farmbench'` outside dispatcher context (STILL OPEN)

`tools/registry/market-rhythm.ts:37-38` uses `const seed = typeof context?.seed === 'string' ? context.seed : 'farmbench'`. A caller invoking the tool without a seeded context gets a different bid stream from the run seed. The dispatcher does pass a seed, so normal runs are safe.

**Fix:** `src/farmbench/tools/registry/market-rhythm.ts:37-38` — make the seed mandatory in `manage_markets` context or read it from `state.runConfig`/clock instead of a fallback literal.

**Positive regression:** Two calls with the same run seed produce the same bid regardless of tool-context plumbing.

**Negative regression:** Omitting context changes the bid sequence; test must fail after the fix.

## Resolved items (not open findings)

- **`place_limit_order` executor is live** — `tools/registry/markets.ts:302-354` parks intent (`cashEffectCents:0`) and `market-system.ts#settleLimitOrdersNight:1252-1399` (called `:329`) fills at the Night close with rejection/expiry notices. The prompt's suspicion is stale. [source-verified]
- **Bid generation is a real noisy seed-derived quote** — `market-rhythm.ts#cashBidCents:137-152` (±2% around the engine close). [source-verified]
- **Weight advice is non-constant** — `weightClassAdvice:155-167` returns wait/sell/finish per class from `WEIGHT_CLASSES:35-38`. [source-verified]
- **Caller-price rejection** — `markets-tool-sell-spot.ts:194,365-368`. [source-verified]
