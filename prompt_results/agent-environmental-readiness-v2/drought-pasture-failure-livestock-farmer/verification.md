# Verification

## Method

Static review of `src/farmbench/` and the named `lat.md/` docs. No shell
execution and no live model provider (operator constraint); the fixed-seed
365-day persona was reasoned about from code paths.

## Sources checked

- Docs: `events-markets.md`, `land-water.md` (Water operations), `compliance-trade.md`, `nutrient-herd-detail.md` (Reserves and mortality), `weather.md`, `tool-domains.md`, `tool-catalog.md`.
- Code: `events.ts` (`droughtActiveForState`), `water-rights.ts` (`droughtSeverityForState`), `livestock.ts` (`createLivestockSystem`, tick setup), `livestock-tick.ts` (`herdHasTickReserves`), `livestock-tick-helpers.ts` (`herdSufficiency`), `grazing.ts` (`isPastureGrowingSeason`, `paddockGrowthKgHa`, `DROUGHT_FORAGE_FACTOR`), `disaster-aid.ts`, `tools/registry/disaster-aid.ts`, `tools/registry/logistics.ts`, `tools/registry/foundation.ts`.

## Reified checks behind the headline findings

- F-H1: `droughtActiveForState` returns event-OR-regime; `droughtSeverityForState` returns 0 unless `isEventActive(state.events, 'drought', ...)`.
- F-H2: `disasterEventActiveOnDay` reads `state.events`, and `FORAGE_DISASTER_EVENTS` gates the id.
- F-M1: `droughtForageFactor(state.climate?.regime?.kind === 'drought')` in `get_herd_status`.
- F-M2: `waterNeedL` in `herdHasTickReserves` has no drought term; `herdSufficiency` line applies `LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER`.
- F-M3: `reserveQualityReport` receives the catalog `dailyWaterL`.
- F-M4: `DROUGHT_FORAGE_FACTOR = 0.1` with a "zero supply" comment.

## Not verified

- Realized survival/profit difference between a drought-prepared and neglected
  herd over a fixed seed (needs a run, out of scope).
