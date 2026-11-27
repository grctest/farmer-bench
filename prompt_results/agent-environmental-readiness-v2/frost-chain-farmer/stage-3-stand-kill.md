# Stage 3 — Stand kill

**Verdict: Functional.** A frost event (or a cold night) converts into a graded kill factor that mutates the stand's stage, quality and death cause; buffers reduce it.

## Design intent

`lat.md/crops#Planting timing and weather losses` grades frost damage via `frostKillFactor`; `lat.md/weather#Field weather#Per-field weather and soil settlement` defines the frost floor.

## Traced caller chain

`settleFieldWeatherAndSoil` (`agronomy-field-weather.ts:104-114`) → `frostKillMinC` (floor clamped to [−5.5,−0.5] °C when a frost event is active) → `agronomy.ts#frostKillGate:455-466` → `timing-curves.ts#frostKillFactor:242-257` → `gradedFrostFactor`, hard kill if ≤0 (`:1344-1358,1417-1431`) → `thermalQuality` (`:1511-1515`).

## What works (source-verified)

- `frostKillFactor` is graded: for a tender stand the ramp reaches zero 2.2 °C below hardiness; a hardened winter crop tolerates 12 °C below (`timing-curves.ts:250-256`).
- `frostKillGate` adds `protectedBufferC = frostBufferC(field) + (guardedLastNight ? FROST_GUARD_BUFFER_C : 0)` (`agronomy.ts:1344-1351`), so both structural cover and an armed guard reduce realized kill.
- A kill sets `stage='failed'`, `dailyQuality=0`, `deathCause='frost'` and caps cumulative quality at 0.02 (`agronomy.ts:1417-1431`); `frostDamagePct` telemetry is written (`:1468-1470`) and observed.

## What is broken / missing for an AI agent (source-verified / runtime)

- `[runtime-probed]` No frost event fires on seed `"1"` and no day in the growing window reaches the −2.2 °C calibrated late-frost trigger (`calibrated-weather.ts:330-335`), so the graded kill is not exercised in the example year.
- The field frost floor is clamped to at most −0.5 °C under an active frost event (`agronomy-field-weather.ts:105`), while `frostKillFactor` needs the min to fall several degrees below hardiness for a hard kill; a "frost" event may therefore produce only partial grade loss, not death.
- `hardinessThresholdC` in `agronomy.ts:211-225` is a third hardiness table (`−5` for small grains/canola, `−8` for alfalfa/cover, `0` default) that disagrees with the water-rights planting hardiness table.

## How to fix

Unify hardiness across `agronomy.ts`, `water-rights.ts` and `weather.ts`; lower the frost floor clamp or raise event severity so a hard kill is reachable on a fixed seed; add a seeded frost event band test asserting a stand can fail.
