# Stage 1 — Orientation

Intent: a price-observation tool must expose the seeded path, current evening close and holiday pulse days before any sale (`lat.md/events-markets#Market report rhythm`, `lat.md/marketing-channels#Marketing channels`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable — injected `EIO` aborted every attempt before dispatch. Source-verified only.

**Source symbols inspected:** `buildObservation` (`engine/observe.ts:2280`; callers `tools/registry/observe.ts:310`, `runner/play.ts:67`), `marketPrice`/`createMarketState` (`engine/markets.ts:376-416,537-539`; read tool `tools/registry/observe.ts:839`), `marketPriceUnit` (`markets.ts:228-240`), `quotes.ts` read helpers (`tools/registry/quotes.ts:203,230,376`).

- `get_market_prices` (`tools/registry/observe.ts:839`) returns `state.market ?? createMarketState()` including `pricesCents`, `priceProfiles`, `priceProvenance`, and `lastClose`; `quotes.ts:203,230` adds current spot and forward quotes per crop.
- `marketPriceUnit` maps flower crops to `bunch` (`:228-240`), so an agent sees bunch-denominated closes for `cut_flowers`/`sunflower_flowers` rather than bushels.
- `lat.md/events-markets#Market report rhythm` describes the opt-in notice cadence; notices are advisory and do not change the close (`market-system.ts:241-260` applies the price spike overlay independently).

**Verdict:** `works` for disclosure; notices alone are advisory.

**Findings:** F-04 (no runtime proof).
