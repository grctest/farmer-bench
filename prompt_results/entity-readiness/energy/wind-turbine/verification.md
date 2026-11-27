# Verification — Wind turbine site (wind)

All checks below are **source-verified** direct reads of the current repository. No runtime probe was run, so no success path is claimed.

## Symbols verified present and wired

- `engine/diversified-enterprises.ts:77-100` wind in ENERGY_TECHNOLOGIES, 1,400,000c capital / 160,000c revenue, 6 kW/ac PR 0.35.
- `engine/diversified-enterprises.ts#settleEnergyContracts:788-818` wind branch `capacityKw * performanceRatio * 8760 * seasonWindMultiplier`, rounded to whole kWh, condition factor applied, floor max(annualRevenue*0.4, metered), export 0.5*generated.
- `engine/diversified-enterprises.ts#windResourceMultiplier:143-146` clamp(meanWind/ref, 0.4, 1.6); `#windSeasonMeanMs:149-162` falls back to reference when no readings.
- `tools/registry/diversification.ts:211-227` state-derived weather and wind multiplier, caller cannot pass seed, kWh, price or multiplier.
- `engine/weather.ts#applyClimateRegimeState:1566` applies regime wind multiplier to daily windMs; `REGIME_SOLAR_WIND:1625-1638` published values.
- `engine/state/invariants-extra.ts#assertDiversifiedState:256-270` bounds capacityKw, performanceRatio and settled wind stamps.
- `engine/scoring.ts#structureNavBasisCents:296-298` and `accounts_payable` at `:1185` carry structure condition and decommission liability into NAV.
- `engine/power-system.ts#POWER_BUY_CENTS_PER_KWH:51` = 8; export tools `sell_power_export` with lien gate and ignored caller price.

## Stale, absent or mis-cited symbols

- `ENERGY_CONTRACTED_FLOOR_SHARE` is exported, not private (WI-03).
- `solarMjToday` is in observe-views.ts, not observe.ts (WI-03).
- Published regime wind multipliers are not the direct settlement inputs (WI-02).

## Not verified

- No fixed-seed dispatcher run, no Night/tick execution, no live model provider.
- No claim that a ledger/NAV posting succeeds at runtime; only that callers and invariants exist in source.
- `lat check` was not used to validate this audit's claims; `lat.md/` was read but not modified.
