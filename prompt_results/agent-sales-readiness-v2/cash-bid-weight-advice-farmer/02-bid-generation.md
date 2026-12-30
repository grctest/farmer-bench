# 02 — Bid generation

## Question

Does `cashBidCents` emit a seeded noisy bid tied to a real market close?

## Source trace

`src/farmbench/engine/market-rhythm.ts#cashBidCents` (line ~309):

- Resolves the base from `basePriceCentsPerUnit` (lot-bound path, supplied by
  `spotQuoteForLot`) or `state.market.pricesCents[marketCrop]` (unbound path).
- Draws `uniform(seed, 'markets.report', day, bid:<crop>:<yearIndex>:<phase>, 0)`.
- Returns `round(current * (0.98 + cadence * 0.04))`, clamped to ≥ 1.
- Returns `null` when there is no price.
- Deterministic for a fixed seed/year/day/phase; changes every phase.

Live caller chain:

`manage_markets action=bid` (`src/farmbench/tools/registry/market-rhythm.ts`)
→ `cashBidCents` → `marketRhythmToolEntries` → `TOOL_REGISTRY` (registry.ts:141)
→ `availableToolsForState` / dispatcher. No other caller (`rg cashBidCents`:
4 hits: definition, import, unbound route, lot-bound route).

## What the unbound path returns

`manage_markets action=bid` with `crop: 'corn'` at seed 1, day 1 morning:

```json
{"crop":"corn","bidCents":468,"unit":"bu","spotQuoteCentsPerUnit":460,
 "spreadCentsPerUnit":8,"bidBasis":"market-close"}
```

- The reference quote is the live `market.pricesCents['corn']` (460 c/bu), the
  same value `get_observation` publishes for the lot quote base.
- The bid is seeded and bounded to ±2% of the close.
- The bid **can be above** the close: at seed 1, day 1 it is `+8 c/bu` (468 vs
  460). The symmetric formula means a "cash bid" can advertise a price higher
  than what settlement will pay.
- The lot-bound form (`lotId`) returns the settleable `spotQuoteForLot` quote
  or a `sell_spot`-compatible `enablingTool`:

```json
{"lotId":"L-PROBE-CORN-1","crop":"corn","priceCentsPerUnit":460,
 "unit":"bu","bidCents":466,"spotQuoteCentsPerUnit":460,
 "spreadCentsPerUnit":6,"bidBasis":"lot-quote","enablingTool":"sell_spot"}
```

Error handling observed at seed 1:

- missing `crop` and `lotId` → `VALIDATION_ERROR`;
- unknown crop → `UNKNOWN_CROP`;
- unknown lot → `UNKNOWN_LOT`;
- `lotId` + mismatched `crop` → `VALIDATION_ERROR`;
- flower/ornamental lot → shared `NON_BUSHEL_LOT` gate (only flower lots are
  blocked by `bushelOnlyLotBlock`; hay/ton lots return a bid because spot
  supports weight units).

## Assessment

**Works mechanically.** The bid is a genuine seeded, bounded signal tied to a
real state-derived close, with a live caller and a clear lot-bound quote.
**Findings:** (a) the signal is not persisted and cannot be referenced by
settlement; (b) the bid can exceed the settleable quote, so "sell when bid >
spot" is not a realizable edge; (c) the bid value changes per phase even though
`sell_spot` is evening-only.

Evidence classes: `source-verified`, `runtime-probed`, `test-verified`
(`market-rhythm.test.ts`: "cash bids are noisy but bounded around the spot
price", "a cash bid changes with the year and the phase",
"lot-bound bids report the sale quote, unit, spread and enabling tool").

## Fix

- Clamp the bid to the settleable quote (`Math.min(spot, noisy)`) or rename it
  `indicativePriceCents` and publish `settlementBasis: 'spotQuote'`.
- Key the bid to `yearIndex/day` only, or explicitly document the phase
  cadence in the description.
- Persist the last bid or accept it as a sale `signalRef` so the sale memo can
  trace the decision (see F-01).
