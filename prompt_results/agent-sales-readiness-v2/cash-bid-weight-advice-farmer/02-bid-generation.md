# Stage 2 — Bid generation

> Does `cashBidCents` emit a seeded noisy bid tied to a real market close?

**Answer: yes, and it is never honoured.** The bid is a deterministic ±2% draw
around the current market close or the canonical lot quote. It is addressed by
day only (not year or phase), and no settlement path consumes it.

## What the design docs claim

- `lat.md/events-markets.md#Market report rhythm`: "`cashBidCents` gives a noisy
  daily bid" and "Cash bids and `supplyShockReadContext` remain advisory, not
  settlement authorities."
- `lat.md/events-markets.md#Market report rhythm`: a lot-bound bid "anchors the
  bid to `spotQuoteForLot`, returns the settleable quote, unit, spread and
  `sell_spot` action".

## What the code actually does

`src/farmbench/engine/market-rhythm.ts#cashBidCents` (lines 268–291):

```ts
const marketCropId = marketCrop(crop);
const current = basePriceCentsPerUnit ?? state.market?.pricesCents[marketCropId];
...
const cadence = uniform(seed, 'markets.report', state.clock.day, `bid:${marketCropId}`, 0);
return Math.max(1, Math.round(current * (0.98 + cadence * 0.04)));
```

- The base is the live market close, or the canonical lot quote when the tool
  passes `quote.priceCentsPerUnit`.
- The draw uses the `markets.report` stream at `(seed, day, "bid:<crop>", 0)`.
  `yearIndex` and `phase` are absent, so the same calendar day in every year
  yields the same bid.
- The range is exactly ±2% of the base, rounded to whole cents, floored at 1.

`src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`:

- unbound (`action: 'bid'`, no `lotId`, lines 87–120) returns
  `{ crop, bidCents, unit, bidBasis: 'market-close' }`;
- lot-bound (lines 121–171) returns the `spotQuoteForLot` fields plus
  `bidCents`, `spotQuoteCentsPerUnit`, `spreadCentsPerUnit: bidCents - quote`,
  `bidBasis: 'lot-quote'` and `enablingTool: 'sell_spot'`.

Neither branch mutates state, and no other module imports `cashBidCents`
(`grep` over `src/farmbench`: only `tools/registry/market-rhythm.ts`).

## Live-caller chain

```
manage_markets action=bid (tools/registry/market-rhythm.ts:79-171)
  -> cashBidCents (engine/market-rhythm.ts:268)
       -> state.market.pricesCents (engine/markets.ts#stepMarketPrices)
       -> spotQuoteForLot (engine/markets.ts:843)           // lot-bound only
  -> returns data; state is the input state               // no settlement
sell_spot (tools/registry/markets-tool-sell-spot.ts:128)
  -> sellSpotLot (engine/markets.ts:932)
       -> effectivePrice from spotQuoteForLot, NOT from bidCents
```

## Fixed-seed probe (`--seed 1`, pure helpers)

```
$ bun -e "... cashBidCents(state, 'corn', '1') ..."
day 1  corn close 500 -> bid 494   soy 1220
day 2  corn close 500 -> bid 510   soy 1216
day 3  corn close 500 -> bid 502   soy 1220
same day next year (yearIndex 1) -> 494        # identical to year 0
lot quote base 512 -> bid 506
```

The probe shows the noise is real and bounded, and that year is not part of the
coordinate.

## What works

- Deterministic and bounded: same seed/day/crop gives the same bid, and the
  value can never leave ±2% of the base.
- Tied to real state: the close comes from `stepMarketPrices`; the lot base is
  the same `spotQuoteForLot` the sale uses.
- Unit-aware and fail-closed: ornamentals are rejected through
  `bushelOnlyCropBlock`/`bushelOnlyLotBlock`, unknown crops/lots return stable
  codes, and a wrong `crop` for a named lot is a `VALIDATION_ERROR`.

## What is broken or missing for an AI agent

1. **The bid is not executable and can exceed the settleable quote**
   (`F-BID-1`, medium). The bid is symmetric noise: on day 2 seed 1 it is 510
   when the close is 500, but `sell_spot` settles from the quote (and then
   charges friction). `spreadCentsPerUnit` is presented beside
   `enablingTool: 'sell_spot'` with no label saying the bid cannot be obtained.
2. **The bid ignores year and phase** (`F-BID-2`, low). `uniform` is addressed
   by day only, so day 1 of year 2 repeats day 1 of year 1 exactly.
3. **The unbound read has no comparison quote** (`F-BID-3`, low). Only the
   lot-bound form returns `spotQuoteCentsPerUnit`; a crop-only bid cannot be
   compared with what a sale would actually pay, and `get_spot_quote` requires
   a lot id.
4. **The bid is dominated by existing reads** (`F-BID-4`, low). `get_spot_quote`
   (`tools/registry/quotes.ts:105-144`, phase `'*'`, read-only) already publishes
   the exact settlement quote, grade and standing. The bid adds noise, not
   information, and no persisted signal is written that `sell_spot` could use.

## Fix

- Draw on `(seed, 'markets.report', absoluteDay, 'bid:<crop>')` or fold
  `yearIndex` into the coordinate so bids vary by year.
- Always return `settleableQuoteCentsPerUnit`, `expectedNetCentsPerUnit` (quote
  minus the same friction `sell_spot` charges), and an explicit
  `advisory: true, settlementAuthority: false` label.
- If the bid is meant to be actionable, return a ready `place_limit_order`
  argument set (crop, lotId, quantity, limit) instead of a bare number, or
  persist it as an advice signal the sale path can consume.
- Do not advertise `sell_spot` as the enabling tool for a value that
  `sell_spot` will not pay.

## Evidence

| Claim | Evidence | Kind |
|---|---|---|
| ±2% seeded around close/quote | `engine/market-rhythm.ts#cashBidCents` 268–291 | source-verified |
| Day-only coordinate | same function, `uniform(..., state.clock.day, ...)` | source-verified |
| One live caller, no settlement caller | `grep cashBidCents` over `src/farmbench` | source-verified |
| `sell_spot` does not read the bid | `tools/registry/markets-tool-sell-spot.ts` (no `bidCents` read); settles via `sellSpotLot` | source-verified |
| Probe numbers above | seed `1` helper calls | runtime-probed |
