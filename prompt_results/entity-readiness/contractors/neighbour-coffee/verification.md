# Verification - neighbour coffee

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`: `neighbour_coffee` row (0.55 accuracy, 0.08 bias, 0c, 1-day lag, 0.25 owner-hours, sellsRecommendation false).
- Rumour machinery in the same module: `rumourTruthRate` (149), `RUMOUR_RELIABILITY` (167), `rumourReliability` (178), rumour item/price-claim shapes (187+).
- Advice is exposed through `src/farmbench/tools/registry/info-advice.ts`.

## Not verified

- The exact persistence and expiry of a rumour.
- Any economic outcome (no probe).

## Enhancement pass

Re-verified against current source (no runtime probe; `bun test`, the harness,
providers and the `lat` CLI were not run).

- **Re-verified (source-verified):** `neighbour_coffee` row
  (`info-network.ts:56-64`); rumour helpers (`info-network.ts:149-184,222-248`,
  briefing draw `335-382`); zero-cash gate and owner-hour charge
  (`tools/registry/info-advice.ts:487-508,626-691`); 1-day lag staging
  (`market-advice.ts:316-355`); advice persistence
  (`info-advice.ts:705-724`); `sellsRecommendation: false` honoured
  (`info-network.ts:481-484`).
- **Corrected:** stage 7 evidence - "suggestion only" is imprecise: a delivered
  price signal from this source can move a `sell_spot` quote inside the shared
  100 bps cap (`market-advice.ts:513-547`,
  `tools/registry/markets-tool-sell-spot.ts:679`). The source still cannot set
  the market price, so the verdict stays Fully functional.
- **Invalidated:** none.
- **New:** `NB-N1` (Low) - staged reads are FIFO-truncated to 24 after charging
  (`info-advice.ts:705-720`, `market-advice.ts:56`); 0.25 owner-hours can be
  lost. Shared fix with the market-analyst report (`MA-N2`).
- **Not re-verified:** rumour persistence/expiry across a year boundary; any
  economic outcome.

Queries used: `grep PUBLISHED_ADVICE_SOURCES|neighbour_coffee|rumourTruthRate|RUMOUR_RELIABILITY|rumourReliability|rumourItem|adviceObservation|adviceQualityMultiplier|MIN_ADVICE_ERROR_BAND_MULTIPLIER`
over `engine/info-network.ts`; `grep adviceOwnerHoursToday|chargeAdviceHours|ownerHoursToday`
over `engine/market-advice.ts`; `grep adviceSalePriceMultiplier` over
`src/farmbench`; direct reads of `info-network.ts:40-380`, `market-advice.ts:150-230`,
`tools/registry/info-advice.ts:445-800`.

Evidence classes: source-verified only. No committed artifact or historical
evidence was used to establish current status.
