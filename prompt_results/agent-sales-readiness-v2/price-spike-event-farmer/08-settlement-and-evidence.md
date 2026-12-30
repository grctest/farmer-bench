# 08 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the bumped price actually
landing in cash, receivables, NAV or buyer standing, or is the event cosmetic?

**Result:** the event is not cosmetic — the sale posts real cash at the
engine-derived bumped quote and moves buyer reputation — but over a fixed
`--seed 1` 365-day season there is **no natural price spike** to trade, and the
realized bump is capped by the lot's booked value. The post-expiry stale close
also lets a sale collect the expired bump for an extra day.

## What works

- **Cash settlement.** `sell_spot` calls `sellSpotLot`, which posts a balanced
  ledger entry and returns `grossRevenueCents`, `revenueCents`,
  `frictionCents`, `netRevenueCents`.
  `runtime-probed` (armed day-3 spike, 100 bu corn, book-1000 lot):
  `grossRevenueCents: 60500`, `frictionCents: 151`, `netRevenueCents: 60349`,
  cash delta `+60349` (`probes/probe-price-spike-loop.seed1.out`).
- **Buyer standing.** `sell_spot` calls `recordBuyerSale`
  (`buyer-standing.ts:229`), which calls `recordSaleReputation`
  (`reputation.ts:252-259`) and adds `+2` reputation when revenue ≥ 50,000
  cents (the probe sale booked 60,500 revenue). The standing readout is
  available through `get_standing` (`observe.ts:1519`) and
  `get_market_standing` (`market-channels.ts:475`). `get_market_standing`'s
  `counterpartyStanding` stays empty for spot sales because the reputation map
  is the authority; this is a read-surface split, not a missing settlement.
- **NAV.** No phantom gain: the lot leaves inventory at its booked value and
  cash receives the engine quote minus friction. In the probe, the NAV delta
  for the book-1000 fixture was `-39,651` cents because the fixture booked the
  lot at 1,000/bu while it settled at 605; with a real harvest booking of
  `crop.base_price × settledValueFactor` (460c for corn), the settlement price
  is capped at the same book value, so the spike does not create a NAV gain
  beyond book. See [05-market-wiring.md](05-market-wiring.md).
- **Full 365-day season.** Running the exact `createEventSystem` draw for
  `--seed 1` over all 1,460 ticks of year 0 returns zero `price_spike` hits
  (`probes/probe-event-roll.seed1.out`). When the event is staged through the
  public `arm_disaster_campaign` tool on seed 1, the full observe → quote →
  reject → sell → cash → standing loop works (probes above). A natural seed-7
  roll follows the same path (`probes/probe-natural-roll.seed7.out`).

## What is broken or missing for an AI agent

1. **Seed 1's 365-day season has no event to trade.** For an event-timing
   persona required to use `--seed 1`, the whole edge is unreachable without
   the paid/staged `arm_disaster_campaign` path. The run's default season has
   no price spike on seed 1 (or years 1–2).
2. **The spike does not move NAV for normal inventory.** Inventory NAV is
   carried at booked value (not the spiked market), and settlement is capped at
   `min(book, quote)`. The event therefore changes the *timing* of a sale at
   book, not the farm's NAV.
3. **Post-expiry cash leak.** The day-4 sale in
   `probes/probe-price-spike-expiry.seed1.out` settled at 609 with
   `spikeMultiplier: 1` and `baseCorn: 461`, i.e. the expired spike was paid.
   On the natural seed-7 roll the same leak occurs (sale at 628 after
   `expiresAtTick: 99`).
4. **No evidence artifact for a naturally rolled seed-1 spike** exists because
   there is none; the benchmark's seed-1 reference year does not exercise this
   event.

## Fix

- Fix the expiry overlay per [04-close-update.md](04-close-update.md) so
  expired events cannot settle at the bumped quote.
- Make the event-aware book cap per [05-market-wiring.md](05-market-wiring.md)
  so the spike can actually realize above book for ordinary grain lots.
- For a fixed-seed 1 "price spike farmer" scenario, either publish a scenario
  that stages `price_spike` on a known day (via `arm_disaster_campaign` or a
  run-config field) or choose a seed that rolls one (7, 9, 13, 16, …).
- Add a seeded regression test: seed 1 + staged price spike; assert
  `get_spot_quote`/sale receipt price, cash delta, expiry reset, and that
  post-expiry sales return the unshocked close.

## Evidence

- `doc-verified`: `lat.md/events-markets.md#Markets and prices`,
  `lat.md/marketing-channels.md#Advice-led spot decisions`,
  `lat.md/scoring.md#NAV and outcomes`.
- `source-verified`: `markets.ts#sellSpotLot`, `markets.ts#sellSpot`,
  `buyer-standing.ts#recordBuyerSale`, `reputation.ts#recordSaleReputation`,
  `scoring.ts#computeNav`, `market-sale-paths.ts#settledLotPriceCents`,
  `crop-completion-harvest.ts` (lot booking).
- `runtime-probed`: `probes/probe-price-spike-loop.seed1.out`,
  `probes/probe-price-spike-expiry.seed1.out`,
  `probes/probe-natural-roll.seed7.out`,
  `probes/probe-event-roll.seed1.out`,
  `probes/probe-book-cap.out`.
