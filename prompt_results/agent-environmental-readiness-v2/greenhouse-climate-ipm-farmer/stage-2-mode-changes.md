# Stage 2 - Mode changes

Do opt-in and mode changes mutate state and charge `CLIMATE_ENERGY_CENTS` on the shared Night
pass, including owner-only farms?

## Public surface

- `build_protected_structure` -> `src/farmbench/engine/protected-cultivation.ts#buildProtectedStructure`
- `manage_greenhouse action=enable|disable|climate` ->
  `src/farmbench/engine/greenhouse-climate.ts#enableGreenhouseClimate`,
  `#disableGreenhouseClimate`, `#setGreenhouseClimate`
- Night: `src/farmbench/engine/labor-system.ts#runNightDomainPasses` ->
  `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight`

## What the design docs promise

`lat.md/crops.md#Greenhouse climate and IPM`: opting in and choosing a mode are real
decisions; the nightly call runs in the shared night pass so owner-only farms also drift
humidity and pay climate energy; `CLIMATE_ENERGY_CENTS` is 400 vent / 2,400 heat / 800 closed.

## Source trace

- `buildProtectedStructure` requires cash for the capital (greenhouse 6,000,000 cents),
  posts `equipment`/cash, adds a field `protectedStructure`, a `state.structures` row and an
  `extendedSystems.protectedStructures` record. It refuses an already-protected field, a fish
  pond field or an energy site.
- `enableGreenhouseClimate` requires `field.protectedStructure`, refuses a second enable, and
  writes mode `closed`, setpoint 18, humidity/target 70, degreeHours 0, sticky 0, releases 0.
- `setGreenhouseClimate` refuses a missing seam, an unknown mode, an out-of-band setpoint
  (2-40) or target humidity (30-95), and refuses a mode blocked by an active fault (sensor
  blocks all, heater/vent block their own mode). It writes mode/setpoint/target.
- `advanceGreenhouseNight` runs for every field with a seam inside `runNightDomainPasses`,
  which both the hired-labour path and the owner-only path call (`labor-system.ts`), so
  energy and drift are applied on owner-only farms too.
- Energy is `round(CLIMATE_ENERGY_CENTS[mode] × greenhouseEnergyFactorForDay(seed, day,
  climate))` debited to `utilities` against cash (`chargeGreenhouseEnergy`), only when cash
  covers it.

## What works

- Opt-in and mode changes mutate persisted state and are visible in status and observation.
- The Night pass is shared; owner-only farms are not skipped.
- A faulted controller cannot be switched into its faulted mode, and a sensor fault blocks all
  modes until serviced.
- Energy scales with outside temperature (heat demand and vent demand bounded to ×2).

## What is broken or missing for an AI agent

1. **Energy fails open (Medium).** `chargeGreenhouseEnergy` returns the state unchanged when
   `finance.cashCents < energyCents`; the climate still operates, humidity still drifts and
   heat mode still raises inside temperature. A cash-strapped agent gets heating for free,
   which removes the "leaving a structure on heat is a real cash decision" consequence.
2. **Base structure energy is charged on top of climate energy (Medium).** `runNightAutomations`
   (`src/farmbench/engine/automation.ts`) calls `advanceProtectedNight`, which charges
   `PROTECTED_STRUCTURES[kind].energyCentsPerNight` for **every** installed structure,
   including climate-seamed ones; `advanceGreenhouseNight` then charges the climate mode as
   well. The fallback loop inside `advanceGreenhouseNight` explicitly skips climate fields
   (`if (climateFieldIds.has(structure.fieldId)) continue`), so the two paths disagree about
   whether a climate-controlled structure also pays base energy. Heat mode on a greenhouse can
   therefore pay 900 + up to 4,800 cents a night.
3. **A faulted controller bills full mode energy (Medium).** With a heater fault the inside
   temperature falls to `outside + 3`, but `CLIMATE_ENERGY_CENTS.heat` is still charged (and
   scaled by heating demand). Fault nights should not bill the unusable mode at full rate.
4. **`disable` destroys the cover but keeps the asset (Medium).** `disableGreenhouseClimate`
   calls `clearProtectedStructureSeams`, which removes the field cover and climate and the
   `protectedStructures` record but leaves the structure in `state.structures` (still NAV)
   and pays nothing. There is also no way to stop climate energy while keeping cover:
   `closed` still costs 800 cents a night.
5. **Defaults overwrite tuned settings (Low).** `manage_greenhouse action=climate` defaults
   `setpointC` to 18 and `targetHumidityPct` to 70, so switching mode without repeating them
   silently resets a previously tuned setpoint/target.
6. **Regime-bypassed weather (Medium).** `advanceGreenhouseNight` and
   `greenhouseEnergyFactorForDay` call `dailyWeather(seed, clock.day)` rather than
   `src/farmbench/engine/weather.ts#weatherForRunDay`/`#weatherForField`, so the climate
   regime and the greenhouse site's microclimate are not consumed (see stage 3).

## How to fix

- In `chargeGreenhouseEnergy`, either refuse the mode when cash is short (alert + fallback to a
  cheaper mode) or accrue an unpaid-energy receivable; never silently operate free.
- Decide one authority for base energy: either skip climate-seamed structures in
  `advanceProtectedNight`, or document that climate energy is additive and remove the
  contradictory skip in the fallback.
- Zero (or heavily discount) mode energy while the matching fault is active.
- Make `disable` either a pure climate-off (keep cover) or route it through the
  `sell_structure` settlement; add a "climate off" mode with zero energy.
- Only override setpoint/target when the caller supplied them (`input['setpointC'] !==
  undefined`).
- Route the Night weather read through `weatherForRunDay`/`weatherForField`.
