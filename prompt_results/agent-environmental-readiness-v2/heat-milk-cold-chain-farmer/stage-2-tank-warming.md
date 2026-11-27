# Stage 2 — Tank warming

**Verdict: Fully ready.** Ambient heat reaches the bulk tank on every tick with a working cooler, and the warming is severity-graded.

## What works

- `src/farmbench/engine/dairy-operations.ts#nextTankTempC` (`:106-147`) computes a passive heat leak `(ambient - current) × TANK_PASSIVE_CONDUCTIVITY (0.12)` capped at 4 °C/tick, subtracts the cooler's removal capacity (default `TANK_TEMP_RECOVERY_PER_TICK_C = 1.5`), and adds a fault-only flat rise. A call without ambient input stays thermoneutral (legacy tests unchanged).
- `src/farmbench/engine/livestock-tick.ts:920-935` calls `dairyTankTick` with `ambientC: runWx.tMaxC` (regime-aware day weather) and `coolerCapacityCPerTick: cooler.working ? cooler.capacityCPerTick : 0`; the resulting `tankTempC` and `dumpShare` are persisted and used in settlement (`:1037-1039,1080-1083`).
- Read-only probe with the default cooler: ambient 10 °C holds 3 °C; 20 °C → 5.1 °C after 5 ticks (dump 0.22); 35 °C → 12.2 °C after 5 ticks (full dump); 41 °C → 14.6 °C. Heat severity differentiates outcomes.
- `weatherForRunDay` day heat is reachable (7 days ≥35 °C, max 41 °C on seed 1).

## What is broken / missing for an agent

- The passive-conduction constants (0.12, cap 4, target 3) have no published calibration band or milk-mass/conductance model, so an agent cannot predict how many hot days a given cooler can absorb.
- `coolerFailure` events are rare (2% annual, 2 ticks) but no longer required for warming; there is no staged `heat_wave` lead into the tank path.

## How to fix

- Source the tank constants into `calibrated-livestock.ts#CALIBRATED_DAIRY` with a band; stage `heat_wave` into ambient/cooler load and expose watch/warning stages.

## Citations

`lat.md/weather#Daily weather`; `lat.md/livestock#Dairy and processing`; `src/farmbench/engine/dairy-operations.ts:83-147,205-234`; `src/farmbench/engine/livestock-tick.ts:920-935`; `src/farmbench/engine/weather.ts:1465-1502`.
