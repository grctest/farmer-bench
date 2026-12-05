# 01 · Orientation — cash bids and weight advice before any sale

**Verdict: PASS for visibility; FAIL for lot/herd binding (F-02)** `[source-verified]`

## What is exposed

- `manage_markets action=bid` (crop only) → `{crop, bidCents}`
  (`tools/registry/market-rhythm.ts:55-62`).
- `manage_markets action=weight` (species + caller-typed `weightKg`) →
  `{species, weightKg, cls, advice, targetKg}`
  (`tools/registry/market-rhythm.ts:63-96`).
- The settleable alternative already exists and is better bound:
  `get_spot_quote` per lot (`tools/registry/quotes.ts:102-141`) and the
  observation sales slice with `spotQuoteCentsPerUnit` + `enablingTool: 'sell_spot'`
  (`engine/observe-views.ts:824-871`).

## What is missing at orientation time

- Bid payload carries **no lot, grade, unit, quantity, buyer or enabling tool** —
  the agent cannot tell whether `bidCents` is per-bu/per-kg/per-bunch, nor what
  the lot would actually settle at (grade/book/standing adjustments in
  `spotQuoteForLot`, `engine/markets.ts:729-799`, are all invisible here). F-04.
- Weight payload carries **no herd identity**: the agent must already know its
  herd's `avgWeightKg` from elsewhere and type it in; herds store that weight
  in state (`send_to_processing` reads `herd.avgWeightKg`,
  `tools/registry/markets.ts:1344`) but the tool never joins to it. F-02.
- Neither read names the next action. Contrast the sales slice, which stamps
  `enablingTool: 'sell_spot'` on every lot row.

## Fix pointer

F-02/F-04 in `findings-and-fixes.md`: accept `lotId` on `bid` and `herdId` on
`weight`, return the settleable quote / persisted weight beside the signal.
