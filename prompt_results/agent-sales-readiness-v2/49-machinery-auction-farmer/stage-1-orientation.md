# Stage 1 - Orientation

- Status: **works**, with an estimate-parity defect.
- Probe convention: `--seed 1`; read only. No dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (machineListings at line 1481), `src/farmbench/tools/registry/quotes.ts#get_auction_quote`, `src/farmbench/engine/machinery.ts#auctionHammerWithReserve`.

## What works

- The observation sales slice publishes open machine auction listings with `reserveCents`, `bookCents`, `grossEstimateCents`, `reserveMet` and `enablingTool: 'settle_machine_auction'` (`observe-views.ts:1481-1517`), so an agent sees a listing, its reserve and a hammer estimate before acting.
- `get_auction_quote` (`quotes.ts:530-586`) is a read-only pre-listing quote from state-derived book/condition/hours plus `auctionSettlement` net fees, and it echoes caller `bookCents`/`condition` in `ignoredArgs`.

## What is broken

- The observation estimate is not a preview of settlement. It uses `machineBookValueCents` (`observe-views.ts:1497`) while settlement uses `fullConditionValueCents` (`machinery-auction.ts:213`); it omits the persisted acquisition date (so `machineAgeYearsAt` falls back to the hours proxy); and it seeds from `energyWeatherSeedForState(state)` (`observe-views.ts:1490`) while settlement uses the run seed `context.seed`. A displayed `grossEstimateCents`/`reserveMet` can therefore disagree with the hammer that settles.
- Only `status === 'open'` listings are shown (`observe-views.ts:1482`), while the auction-slot cap counts every listing (`machinery-auction.ts:79`); a `not_sold` listing is invisible but still occupies a slot.

## Fix

Extract one engine quote `auctionQuoteForMachine(machine, listing, seed, clock)` in `machinery.ts` and call it from both `observe-views.ts` and `settle_machine_auction`; include `not_sold`/`relisted` in the slice with their relist state.
