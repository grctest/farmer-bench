# Price-spike-event farmer - sales readiness audit (re-run)

Lens: a seeded `price_spike` bumps a new evening close and the agent sells into
the spike instead of the prior close. The question is whether that edge is
reachable, observable and real for an AI agent playing one 365-day season
through the public tool surface.

Reference seed: `--seed 1` (fixed mode is the default and falls back to `'1'`,
`src/farmbench/settings.ts#resolveSeed`). No model provider was invoked and the
test suite was not run. Evidence is source/symbol tracing plus lightweight
`bun -e` probes that write no files: a fixed-seed RNG replication of the event
roll, a 365-day events-system-only engine run, targeted market ticks, and
dispatcher calls on a real session.

Evidence labels: **source-verified** (file/symbol plus live-caller chain),
**runtime-probed** (fixed-seed/fixed-input probe result quoted below),
**committed-artifact** (`docs/reference/scripted-year-baseline.json`).

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-event-rolling.md](02-event-rolling.md) |
| 3 | [03-event-magnitude.md](03-event-magnitude.md) |
| 4 | [04-close-update.md](04-close-update.md) |
| 5 | [05-market-wiring.md](05-market-wiring.md) |
| 6 | [06-sale-decision.md](06-sale-decision.md) |
| 7 | [07-caller-price-rejection.md](07-caller-price-rejection.md) |
| 8 | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

**Wired end to end, but the edge is inverted on the primary sale path and
absent on the default seed.**

The chain is real: `createEventSystem` rolls the catalog event on a live
system tick, `createMarketSystem` overlays the spike on the unshocked evening
close, `spotQuoteForLot` reads that close, and `sell_spot` posts cash. A
dispatcher probe on seed 1 with an armed spike sold 100 bu of unbooked corn at
610c instead of 462c. Caller-supplied prices are rejected.

But the persona cannot keep that gain:

1. `settledLotPriceCents` pays `min(lot book value, market quote)`. Harvested
   lots are booked at the catalog base price, so a 1.32x spike is absorbed:
   100 bu of corn booked at 462c/bu paid 46,200c with and without the spike.
2. `sell_spot` then charges the raw-market-vs-settled gap as a bid/ask spread.
   On the same sold lot net proceeds fall from 46,085c (no spike) to 31,181c
   (spiked), and a low-book lot goes negative.
3. On the default seed 1 the event never rolls in a 365-day year (0 of 1,460
   ticks), so the persona has nothing to react to unless it arms the event.

## Severity counts

3 High, 7 Medium, 4 Low - see [findings-and-fixes.md](findings-and-fixes.md).

## Key sources

`src/farmbench/engine/events.ts#createEventSystem`, `#rollEvents`,
`#eventSeverityMagnitude`, `#isEventActive`;
`src/farmbench/engine/events-breadth.ts#eventMagnitude`,
`#EVENT_MAGNITUDE_CEILING`, `#EVENT_MAGNITUDES`, `#stockOutImpact`;
`src/farmbench/engine/market-system.ts#createMarketSystem`,
`#marketEventReadout`;
`src/farmbench/engine/markets.ts#stepMarketPrices`, `#spotQuoteForLot`,
`#sellSpotLot`, `#recordMarketClose`;
`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`;
`src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`;
`src/farmbench/engine/transaction-friction.ts#spotSaleFrictionCents`,
`#bidAskSpreadCents`;
`src/farmbench/tools/registry/events.ts#eventsToolEntries`;
`src/farmbench/tools/registry/observe.ts#observeToolEntries`;
`src/farmbench/tools/registry/markets.ts#marketsToolEntries`;
`src/farmbench/tools/registry.ts` (`readToolArgKeys`);
`src/farmbench/tools/input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS`;
`lat.md/events-markets.md`, `lat.md/marketing-channels.md`,
`lat.md/weather.md`, `lat.md/tools.md`, `lat.md/tool-plumbing.md`,
`lat.md/simulation.md`, `lat.md/design-decisions.md`.
