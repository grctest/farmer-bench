# 04 · Signal interpretation — combine bid + advice into a concrete sell decision for a specific lot

**Verdict: FAIL — no join exists between signals and lots/herds** `[source-verified]`

## The missing join

Trace every consumer of the two signals (grep-verified this run):

- `cashBidCents` ← only `manage_markets action=bid` (`tools/registry/market-rhythm.ts:60`).
- `weightClassAdvice` ← only `manage_markets action=weight` (`:93`).
- `WEIGHT_CLASSES` ← only `weightClassAdvice` itself (`engine/market-rhythm.ts:159`).

Neither signal's payload contains a lot id, herd id, quantity, or enabling tool,
and no handler reads a signal to adjust a sale (contrast the advice-signal path
for `sell_spot`, where a persisted `signalRef` boundedly adjusts price
`tools/registry/markets-tool-sell-spot.ts:628-635` — that is the *paid analyst*
signal system, a different seam from these two reads).

## What an agent must do instead (the real decision path)

1. Ignore the bid; read `get_spot_quote`/`get_market_prices` for the settleable
   price (grade/book/standing included).
2. For livestock, ignore weight advice; read herd state and let
   `send_to_processing`'s own gates (cull class `NOT_READY`, delivery slots,
   carcass grades) decide — `tools/registry/markets.ts:1248-1496`.
3. Optionally park a `place_limit_order` whose threshold the agent must pick
   itself — the bid does not prefill or validate it (stage 06).

In other words the persona's intended loop ("read bid + advice → decide → sell
that lot") has **no implementation**; the working loop is a different one that
bypasses both signals entirely. This is the audit's central econ FAIL for 03.

## Fix pointer

F-02: `bid` with `lotId` returns `spotQuoteForLot` price + raw bid + spread;
`weight` with `herdId` reads persisted `avgWeightKg`; both payloads gain
`enablingTool` (`sell_spot` / `send_to_processing`). Pure read-side change.
