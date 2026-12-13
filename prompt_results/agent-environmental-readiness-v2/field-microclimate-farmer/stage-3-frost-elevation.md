# Stage 3 - Frost and elevation

Goal: frost-pocket offsets and relative elevation change a field's night temperature and
stand risk, before the loss lands.

## What works

- `weather.ts#frostPocketOffsetForProfile` is the bounded frost authority: pocket clamped
  to `+/-FROST_POCKET_OFFSET_LIMIT_C` (3 C), elevation clamped to `+/-50 m`, combined as
  `pocket + elevation * 0.01` and rounded. A low pocket therefore gets a colder floor; a
  ridge gets a warmer one.
- `agronomy-field-weather.ts#settleFieldWeatherAndSoil` resolves the profile
  (`fieldWeatherProfileForField`), builds local weather with `weatherForField`, then
  computes `frostFloorC = clamp(-2.2 + frostExposureC, -5.5, -0.5)`, takes
  `frostKillMinC = min(localWeather.tMinC, frostFloorC)` on frost days, and derives
  `fieldAirTemp` from the local series plus `frostExposureC * 0.5`.
- The kill verdict is shared: `crop-kill-gates.ts#evaluateCropKillGates` receives the
  frost-adjusted minimum and protected buffer, applies `frostKillGate` (graded
  `timing-curves.ts#frostKillFactor`) and fails the stand with `deathCause: 'frost'` when
  the graded factor reaches zero unless a live guard is present. The whole-field agronomy
  tick and the per-zone tick use the same gate.
- Protected cultivation adds a closed buffer (`water-rights.ts`/`protected-cultivation.ts#frostBufferC`)
  and an armed frost guard can suppress the kill; `agronomy.ts` reads
  `field.frostGuardOrdinal` for the guarded night.
- The observation publishes the resolved frost profile and local minimum, and
  `get_field_microclimate` shows the local-vs-regional temperature.

## What is broken or missing

- **The harvest frost gate is regional.** `water-operations.ts#frostHarvestGateForField`
  is the field-level delegate, but it has no production caller in `src/`. Both live
  harvest booking sites in `tools/registry-work-order-harvest.ts` (whole-field at 535,
  zoned/selected crop at 876) call `weather.ts#frostHarvestGate` directly with
  `dailyWeather(context.seed, state.clock.day).tMinC` (or
  `forwardHarvestForecastMinC` for sugar beet), plus `frostBufferC(field)`. The gate never
  sees `frostPocketOffsetForProfile`, so a low frost pocket and a ridge get the same
  `FROST_RISK` verdict and the same persisted quality risk. The stand-risk path and the
  booking path therefore disagree about the same night. See FMC-01.
- The opening scenario has one field; per-field frost comparison requires acquiring a
  second field, and acquired fields have no profile (FMC-02), so the comparison is
  neutral-versus-catalog unless the agent sets a profile manually.
- Zone-level frost uses the field's local weather, but the frost guard stamp is
  day-ordinal based; a guard armed for a night is read on the following day in agronomy
  (the frost-chain audit's FC-01). This audit confirms the read but does not re-derive the
  arm/consume ordering beyond source.

## Evidence

`src/farmbench/engine/weather.ts#frostPocketOffsetForProfile` (772-787),
`#frostHarvestGate` (1445-1492),
`src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` (136-158),
`src/farmbench/engine/water-operations.ts#frostHarvestGateForField` (779-811),
`src/farmbench/tools/registry-work-order-harvest.ts` (535-567, 876-906),
`src/farmbench/engine/crop-kill-gates.ts#frostKillGate` (76-87).
