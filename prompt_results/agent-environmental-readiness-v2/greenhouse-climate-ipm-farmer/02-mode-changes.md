# 02 — Mode changes

## Scope

Do opt-in and mode changes mutate state and charge `CLIMATE_ENERGY_CENTS` on the shared Night pass, including owner-only farms?

## Design intent

`lat.md/crops.md#Greenhouse climate and IPM` says `enableGreenhouseClimate` opts a protected field in, `setGreenhouseClimate` chooses vent/heat/closed, `advanceGreenhouseNight` integrates weather and charges mode-scaled energy to utilities, and the nightly call runs in the shared night pass (`runNightDomainPasses`) so owner-only farms also drift humidity and pay climate energy. `CLIMATE_ENERGY_CENTS` is 400 (vent), 2,400 (heat) and 800 (closed) per night.

## What works (source-verified)

- `enableGreenhouseClimate` (`greenhouse-climate.ts:113`) requires a `protectedStructure`, refuses a duplicate seam with `ALREADY_CONTAINED`, and initializes `mode: closed`, setpoint 18, humidity 70.
- `setGreenhouseClimate` (`greenhouse-climate.ts:180`) validates the mode enum, setpoint range 2–40 and target humidity 30–95, and rejects a vent/heat change while that controller component is faulted.
- `advanceGreenhouseNight` is called from `src/farmbench/engine/labor-system.ts:576` inside `runNightDomainPasses`. The owner-only path (`labor-system.ts:651-680`) calls the same `runNightDomainPasses` with `delegationAdvanced=false`, so owner-only farms do run the night seam.
- `CLIMATE_ENERGY_CENTS` (`greenhouse-climate.ts:27`) is multiplied by `greenhouseEnergyFactorForDay` and rounded in `advanceGreenhouseNight` (`greenhouse-climate.ts:551`), then charged through `chargeGreenhouseEnergyOrNotice` to `utilities` with a matching `cash` credit.
- The climate charge replaces the flat protected-structure charge, not double-charges it (`greenhouse-climate.ts:574-599`; `protected-cultivation.ts:408-413`).

## What is broken or missing for an AI agent

1. **HIGH / BLOCKER — the Night tick freezes the clock.** `src/farmbench/engine/automation.ts:893` calls `advanceProtectedNight({ ...next, clock })` from `runNightAutomations`, where `clock` is the *completed* (pre-advance) Night clock. That state is returned with the clock rewound to Night, and only the presence of an exact `Protected-structure energy` posting prevents the branch. A climate-enabled greenhouse posts `Greenhouse energy: <fieldId>`, never the legacy memo, so the guard never skips and the clock is rewound on every night tick. Result: `end_phase` from evening opens the climate Night, then the clock stays at `day 1, phase night` forever; every extra `end_phase` re-runs the same Night and charges the heat bill again. See [findings-and-fixes.md](findings-and-fixes.md) F1.
2. **HIGH — unpaid Night energy fails open.** `chargeGreenhouseEnergyOrNotice` emits `GREENHOUSE_ENERGY_UNPAID` and returns `paid:false`; `advanceGreenhouseNight` keeps the requested mode and drifts humidity, merely preserving the old `degreeHours` (probe-short-cash). There is no forced fallback to `closed`.
3. **MEDIUM — energy uses regime-unaware weather.** The night pass computes inside/outside from `weatherForStateRead` (regime + events) but `greenhouseEnergyFactorForDay` reads raw `dailyWeather`, so the bill is based on neutral weather in a drought/wet year (F3).

## Runtime probe (seed 1)

- `probes/probe-mode-night.seed1.ts` → `probes/probe-mode-night.seed1.out`
  - Owner-only farm confirmed (`state.labour === undefined`).
  - `climate` heat 20 → `code: OK`, state mode `heat`.
  - Night after ending evening: `Greenhouse energy: F-001` posts `utilities` debit / `cash` credit **4,800¢** (2,400 base × weather factor), matching `greenhouseEnergyFactorForDay` (expected 4,800).
  - `degreeHours` becomes 10, `humidityPct` 71.524.
  - `manage_greenhouse action=status` at Night returns `PHASE_NOT_ALLOWED`.
  - The next `end_phase` leaves the clock at `day 1 night` and adds a second 4,800¢ greenhouse energy posting.
- `probes/probe-night-clock-stall.seed1.ts` → `probes/probe-night-clock-stall.seed1.out`
  - Climate disabled: `day1 afternoon → evening → night → day2 morning` (one extra end_phase needed for the structure’s Night pause).
  - Climate enabled: `day1 afternoon → evening → night → night → night → night` (frozen), with repeated `Greenhouse energy: F-001` postings (4,800¢ each).
- `probes/probe-short-cash.seed1.ts` → `probes/probe-short-cash.seed1.out`
  - With cash drained to 0, Night emits `GREENHOUSE_ENERGY_UNPAID` ("4800 cents due, cash -85000"), posts 0 greenhouse energy, leaves mode `heat`, degreeHours 0 and humidity 71.524.

## Verdict for this stage

**Broken end-to-end.** Mode changes and the energy charge are correctly implemented in the engine, but the shared Night caller corrupts the clock, so an owner-only (or hired-labour) farm with a climate-enabled greenhouse cannot advance past the first Night. Fix F1 first; then F2 and F3.

