# Stage 3 — Reference move — macro-coupling farmer

**Status: WORKS — a seeded commodity deviation from the market close base.**

## What works
- `commodityReferenceMovePct` (`engine/input-market.ts:81-94`) returns `((marketPrice - profileBase) / profileBase) * 100`, guarded against non-finite, zero-base and non-positive prices. Probe: `(560,500) → 12`. (**source-verified** + **runtime-probed**)
- The close comes from the live market: `stepMarketPrices` advances only on the evening phase with idempotent `lastClose` (`engine/markets.ts:459-534`), and the order/read callers read `state.market.pricesCents['corn']`. (**source-verified**)
- `engine/marketing-plan.ts#marketClosesForDay` replays the same `stepMarketPrices` evening steps for verification (`:51-75`). (**source-verified**)
- Design anchor: `lat.md/events-markets.md#Markets and prices` (evening-only close, mean-reverting log deviations).

## Broken / missing
- The reference uses the profile base (fallback 500) rather than the calibrated FSA reference 442; no quote discloses which base was used (stage 5). (**source-verified**)
- Energy has no ticker at all, so no energy reference move is computed anywhere. (**source-verified**)

## Fix
- Publish `referenceBaseCents` and its provenance in the quote; add an energy reference stream if the energy beta is to become live.

## Evidence
- `engine/input-market.ts#commodityReferenceMovePct` with live callers in `input-market.ts:699-705`, `tools/registry/markets.ts:1466-1473`, `engine/machinery.ts:1171-1177`; `engine/markets.ts#stepMarketPrices`.
