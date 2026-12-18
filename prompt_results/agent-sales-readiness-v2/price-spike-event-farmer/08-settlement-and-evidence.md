# Stage 8 - Settlement and evidence: does the bumped price actually land in cash, receivables, NAV or buyer standing?

## Evidence inventory

No test suite was run and no model provider was invoked. Three kinds of
evidence are used:

- **engine-year probe** - `src/farmbench/engine/facade.ts#endPhase` driven for
  1,460 ticks with only `createEventSystem` as the tick system (the full
  standard system set is too expensive for this environment; a 96-tick attempt
  exceeded the 115 s limit). This is the real event roller and the real clock.
- **dispatcher probe** - `createRun` -> `endPhase` -> `createSession` ->
  `invokeTool` on seed 1, with a `price_spike` event armed over one evening
  close. This is the real tool path, not a helper re-derivation.
- **committed artifact** - `docs/reference/scripted-year-baseline.json`.

## Probe table

| # | Setup | Observed |
|---|---|---|
| P1 | RNG replication of `createEventSystem`'s price_spike roll, seed 1, year 0 | 0 hits in 1,460 ticks |
| P2 | events-system-only 365-day engine run, seed 1 | `price_spikes []` |
| P2b | same, seed 7 | `[[24,"night",95,99]]` |
| P3 | armed spike over a close, seed 1 | close `462 -> 610`, `spikeMultiplier 1.32`, `closeHistory` 610 |
| P4 | `sell_spot` 100 bu corn, unbooked lot | plain 46,200c vs armed **61,000c** revenue |
| P5 | same, lot booked at 462c/bu | revenue 46,200c both; net **46,085c plain vs 31,181c armed** |
| P6 | same, lot booked at 500c/bu | revenue 46,300 vs 50,000; net 46,184 vs 38,772 |
| P7 | same, lot booked at 300c/bu | revenue 30,000 both; net **13,721 vs -1,083** |
| P8 | `sell_spot` with `priceCents: 9999` | `INVALID_SALE / CALLER_PRICING_IGNORED` |

Committed artifact: `lensCounterfactuals[58]` in
`docs/reference/scripted-year-baseline.json` is
`{lens: "price-spike-event-farmer", seed: "3", metric: "cash", deltaCents: 7952,
pass: true}`. All three baseline attempts are unprofitable with
`harvestedCropLots: 0`, so the artifact shows the event can move cash but says
nothing about a profitable sale loop.

## Where the money goes

**Cash.** The bumped quote does reach `sellSpotLot` and post cash
(P4). But `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
pays `Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` for
lots with a positive book value. Harvested lots are booked at
`crop.base_price.amount_cents * settledValueFactor - dockage`
(`src/farmbench/engine/crop-completion-harvest.ts`, harvest call) and
`src/farmbench/engine/harvest.ts#harvestToInventory` stores
`valueCents = quantity * pricedCentsPerUnit`. Corn's catalog base is 460c
(`src/farmbench/catalog/data/crops/corn.json`) - exactly the day-1 market base
- so a par corn lot has book = unshocked close and the entire spike is
absorbed (P5). Only lots booked above the pre-spike quote (P6) or unbooked
(P4) keep part of the bump, and never more than up to book.

**Net cash is worse.** `sell_spot` charges
`spotSaleFrictionCents({bidUnitCents: effectivePrice, askUnitCents: unitPrice})`
(`src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`,
lines 793-798). `src/farmbench/engine/transaction-friction.ts#bidAskSpreadCents`
is `max(0, ask - bid)`, so the entire market-over-book gap is charged as a
"spread" on a sale of already-owned grain. The spike therefore *reduces* net
proceeds (P5-P7), and can make the sale lose money (P7). The friction model is
documented for round trips (`lat.md/engine-support.md#Commerce and friction`),
not for a one-way sale of inventory.

**Receivables.** A forward signed while the spike is live locks the spiked
spot into a season-long contract:
`src/farmbench/engine/marketing-contracts.ts#signForwardContract` reads
`marketPrice` (line 535) and prices `forwardOfferPriceCents(spotPrice)` (line
564); `get_market_offers` publishes the same spiked `forwardPriceCents`
(`src/farmbench/tools/registry/observe.ts#observeToolEntries`). So a one-day
overlay becomes a durable receivable - the one channel where the spike is not
clipped by book value, and arguably the wrong one.

**NAV.** Inventory enters NAV at `lot.valueCents` -
`src/farmbench/engine/scoring.ts#collectRawSums` sums book value, not the
market quote. The spike does not move NAV, and the capped sale converts book
into cash minus friction.

**Buyer standing.** `recordBuyerSale` runs on every sale, but no price-event
code touches standing; the spike neither helps nor hurts reputation. There is
no event-specific standing channel at all.

## Verdict on this stage

For the default seed-1 year the event never happens, so nothing lands. When it
is armed, the bump lands in cash only for unbooked or above-market-book lots;
for a typical harvested lot it lands as zero and the sell_spot friction makes
the outcome negative. NAV and buyer standing receive nothing. The event is
therefore **real in state but not reliably realizable as a sale edge**.

## Fixes (detail in findings-and-fixes.md)

1. Treat book value as cost basis only in `settledLotPriceCents` (or revalue
   the lot to the current close before sale), keeping the caller-price gate.
2. Charge `sell_spot` a real catalog spread, not `ask - settledBid`.
3. Make the event reachable on default seeds, or publish the seed set.
4. Keep the event overlay and `spikeMultiplier` in one writer, and stop
   writing spiked closes into the forecast history.
