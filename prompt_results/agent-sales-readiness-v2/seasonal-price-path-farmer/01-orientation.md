# 01 · Orientation — seeded path and evening close before any sale

**Verdict: PASS** `[source-verified]`

## What the agent can see

- `get_market_prices` (phase `*`) returns the whole persisted market object —
  `pricesCents`, `priceProfiles` (base + peak days), `priceProvenance`, `lastClose`,
  `basePricesCents`, `spikeMultiplier` — via `state.market ?? createMarketState()`
  (`src/farmbench/tools/registry/observe.ts:892-902`). Registered through
  `observeToolEntries` in `TOOL_REGISTRY` (`tools/registry.ts`).
- `get_market_offers` layers per-crop spot/forward offers and buyer delivery slots
  over the same market (`observe.ts:1656-1706`), with forward price =
  `forwardOfferPriceCents(spot)` = spot × 1.045 (`engine/marketing-contracts.ts:387-400`,
  `FORWARD_PREMIUM_BPS = 450` at :134).
- `get_observation` → `buildObservation` (`engine/observe.ts:2965`) embeds a sales
  slice: per-lot `basePriceCentsPerUnit`, grade discount, buyer-standing multiplier,
  `netQuoteCentsPerUnit`, authoritative `spotQuoteCentsPerUnit` from
  `spotQuoteForLot`, provenance `priceSourceId`, and `enablingTool: 'sell_spot'`
  (`engine/observe-views.ts:795-873`). Lintel chain for the shared trace:
  `buildObservation → buildSalesObservationSlices → spotQuoteForLot`
  (`engine/markets.ts:729-799`).
- `get_spot_quote` (read-only, phase `*`) returns the exact settleable quote for a
  named lot with `enablingTool: 'sell_spot'` (`tools/registry/quotes.ts:102-141`).

## Gaps

- No tool publishes the **seasonal factor itself** or the next pulse day; the agent
  must recompute `seasonalMarketFactor` from `priceProfiles` peak days. See F-04.
- `lastClose` is exposed, so "which close am I looking at" is answerable; but during
  morning/afternoon the close is yesterday's — nothing in the read payload says so
  except by comparing `lastClose.day` with the clock. LOW.

## Fix pointer

F-04 in `findings-and-fixes.md`: add `seasonalFactor` + `nextPulseDay` per crop to
`get_market_prices` (pure projection over `priceProfiles` + clock; no state change).
