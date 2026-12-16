# Stage 1 - Orientation

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/tools/registry/quotes.ts` price quote entries, `src/farmbench/engine/observe-views.ts` sales slices, `src/farmbench/engine/markets.ts#marketPrice` (645), `#marketPriceProvenance` (530).

## What works

The agent can read spot prices per crop (including flower bunches), the futures curve, market channels and the sales slice, plus provenance for each quote (`marketPriceProvenance`). The evening close is persisted in `state.market.lastClose`, so the agent can tell whether today's close exists. Market-report notices are surfaced through the market rhythm status/notice path.

## What is broken

There is no tool that publishes the *upcoming* seasonal pulse dates for a flower crop: `seasonalMarketFactor` is engine-internal, and the profile's peak days are not exposed, so an agent cannot plan to cut into a holiday window from the tool surface.

## Fix

Publish the active profile (peak days and the resulting seasonal factor curve) in the market readout.
