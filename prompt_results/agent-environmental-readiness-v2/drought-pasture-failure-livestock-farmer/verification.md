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

## Enhancement pass

Re-verified against current source: `droughtActiveForState` event-OR-regime (`events.ts:474-482`) vs `droughtSeverityForState` event-only (`water-rights.ts:307-316`); disaster-aid event lookup (`disaster-aid.ts:121-153`, `:249-316`); `droughtForageFactor` regime-only in `get_herd_status` (`tools/registry/foundation.ts:644-646`) vs the observation herd block (`observe-views.ts:2671-2672`); stock-water need without the multiplier (`livestock-tick.ts:401-416`) vs `herdSufficiency` (`livestock-tick-helpers.ts:329-331`); reserve report (`foundation.ts:334-343`, `livestock-reserves.ts:297-330`); `DROUGHT_FORAGE_FACTOR` (`grazing.ts:129-135`).

Queries: `droughtActiveForState|droughtSeverityForState|droughtForageFactor|DROUGHT_FORAGE_FACTOR|LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER|FORAGE_DISASTER_EVENTS|disasterEventActiveOnDay|eventCoversLossDay|disasterAidStatus`; `reserveQualityReport`; `herdHasTickReserves|waterNeedL`; `get_herd_status|herd_status` (all scoped to `src/farmbench`).

Dispositions: F-H1, F-H2, F-M1, F-M2, F-M3, F-M4, F-L1, F-L2 confirmed; NEW-01 added (Medium: `get_disaster_aid_status` description says pre-filing but `disasterAidStatus` requires a complete filing). Not re-probed: realized survival/profit over a fixed seed. Evidence classes: source-verified for every claim; no runtime probe.
