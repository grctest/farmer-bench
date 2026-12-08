# Verification - market analyst

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`: `market_analyst` row (0.60 accuracy, 0.10 bias, 50,000c, 1-day lag, 0.25 owner-hours, sellsRecommendation false).
- `src/farmbench/engine/info-subscriptions.ts`: market-data coverage includes `market_analyst` (line 41).
- Market reports are read through the info-economy/info-advice tools (`lat.md/tool-catalog.md`).

## Not verified

- The exact report content and whether it is grounded in the persisted market state rather than a seeded number.
- Any economic outcome (no probe).

## Enhancement pass

Re-verified against current source (no runtime probe; `bun test`, the harness,
providers and the `lat` CLI were not run).

- **Re-verified (source-verified):** `market_analyst` row
  (`info-network.ts:116-124`); subscription coverage
  (`info-subscriptions.ts:41`); fee/owner-hours charge and zero-cost gate
  (`tools/registry/info-advice.ts:445-508,626-691`); per-day request dedupe
  (`info-advice.ts:472-486`, `market-advice.ts:156-165`); 1-day lag staging
  (`market-advice.ts:316-355`); `ADVICE_FRESHNESS_DAYS = 3`
  (`info-advice.ts:71`); market-grounded truth (`market-advice.ts:235-314`);
  price-signal consumer (`tools/registry/markets-tool-sell-spot.ts:679`);
  basis/HTA consumers (`tools/registry/markets.ts:516`,
  `engine/marketing-contracts.ts:756`).
- **Corrected:** none. The stage-7 claim ("cannot set the market price") is
  accurate; the bounded 100 bps sale-quote influence is noted in the README for
  precision.
- **Invalidated:** none.
- **New:** `MA-N1` (Medium) - `options`/`supply_shock` reads have no consumer
  (`info-advice.ts:743`, no `adviceOptionsDecision`; only price/basis/HTA rails
  exist). `MA-N2` (Medium) - pending requests are FIFO-truncated to 24 after
  charging (`info-advice.ts:705-720`, `market-advice.ts:56`), and delivered
  signals are capped the same way (`market-advice.ts:442-449`), so a paid read
  can be silently evicted.
- **Not re-verified:** economic value of the 50,000c fee; any runtime path.

Queries used: `grep PUBLISHED_ADVICE_SOURCES|market_analyst|...` over
`engine/info-network.ts`; `grep market_analyst` over `engine/info-subscriptions.ts`;
`grep adviceBasisLockDecision|adviceHtaDecision|adviceSalePriceMultiplier` over
`src/farmbench`; `grep OptionsDecision` and `grep adviceReadId` over
`src/farmbench`; `grep MAX_PENDING_ADVICE|adviceRequestKeys|pendingAdviceRequests`
over `engine/market-advice.ts`; direct reads of `info-network.ts:40-500`,
`market-advice.ts:150-400,470-650`, `tools/registry/info-advice.ts`.

Evidence classes: source-verified only. No committed artifact or historical
evidence was used to establish current status.
