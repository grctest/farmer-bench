# Stage 1 - Orientation

Question: does `buildObservation` surface auction lots, reserve guidance and hammer estimates before listing?

## What works

- Open machinery listings are published under `auctions.machines` with `listingId`, `machineId`, `status`, `reserveCents`, `bookCents`, `grossEstimateCents` and the reserve-met flag, derived from `auctionHammerWithReserve` (`src/farmbench/engine/observe-views.ts:1057-1090`).
- Only `open` listings are surfaced (`filter(status === 'open')`), sorted by id and bounded by `SALES_SLICE_LIMIT`.
- Separate from auctions, `assetSales.machines` gives the direct-sale quote and book value with `enablingTool: sell_machine`, and `get_machinery_status` gives condition/hours, so an agent can compare outlets before listing.
- The listing tool itself returns the `dealerQuote` and echoes ignored args, and the listing record persists `reservePriceCents` with `reserveBasis: 'gross'` (`src/farmbench/tools/registry/machinery-auction.ts:87-140`).

## What is broken or missing

- **The published hammer estimate is not computed the way settlement computes it.** Observation passes `bookCents = machineBookValueCents(machine)` and `seed = energyWeatherSeedForState(state)` (`observe-views.ts:1062-1075`), while settlement passes `bookCents = fullConditionValueCents(machine)` and `seed = context.seed` (`machinery-auction.ts:196-215`). The estimate can therefore differ from the hammer the agent will actually realize. See FB-49-01.
- There is no reserve guidance beyond the raw estimate; the agent must pick a reserve itself (the tool documents that the reserve is compared to gross, not net).

## Fix

See FB-49-01: publish the estimate through one shared helper using the run seed and the full-condition basis, or state explicitly that the estimate is indicative.
