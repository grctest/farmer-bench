# 05 · Market wiring — does `createMarketSystem` carry the event-adjusted close onto the sale path?

**Verdict: PASS — suspect seam refuted** `[source-verified]`

## Chain (same-tick, no hand-off gap)

1. `createSession` → `createStandardSystems` order: climate, **events**,
   scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor,
   **markets**, supplyShocks, competitors, finance
   (`engine/systems.ts:134-152,154-220`; `runner/dispatcher.ts:467,488`).
2. Events tick rolls/stages/appends `price_spike` to `state.events`
   (`engine/events.ts:747-915,1025`).
3. Markets tick later in the same phase reads `source.events`, steps the close,
   overlays ×1.32 on `pricesCents`, persists `spikeMultiplier`
   (`engine/market-system.ts:330-385`).
4. Sale path reads the same persisted close: `marketPrice` ←
   `counterpartySalePriceCents` (`market-system.ts:1312,1297-1318`) ←
   `sell_spot`; `spotQuoteForLot` (`engine/markets.ts:749`); Night limit
   executor `marketPrice` (`market-system.ts:1579`); futures marks
   (`market-system.ts:1704-1726`); forward HTA/basis delivery spot
   (`engine/marketing-contracts.ts:1049-1053`).

No event→market registry, queue or flag file exists — the wiring is direct
state flow in tick order, which is stronger than the prompt's suspected
"multiplier lives only in the market step" seam (it lives in `createMarketSystem`,
downstream of a live event roll).

## Caveats

- Assembly is conditional on the events catalog being supplied
  (`systems.ts:160-162`): a raw `createStandardSystems()` with no options has
  **no events system and no spikes** — same raw-vs-session split as rhythm
  (audit 02 F-02), here for events. Dispatcher sessions always supply it.
- `spikeMultiplier` is write-only after this stage: declared
  (`engine/markets.ts:59-60`), written (`market-system.ts:380`), read by no
  consumer (grep-verified) — F-06. The bump itself is fully carried by
  `pricesCents`, so this is a reporting gap, not a functional one.
