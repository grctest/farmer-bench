# Stage 5 — Nightly wiring

**Question:** is blowout evaluated each night in the agronomy loop, not just on demand?

## What works

- The blowout check lives in `settleFieldWeatherAndSoil` (`src/farmbench/engine/agronomy-field-weather.ts:84-155`), called from `createAgronomySystem.run` for every field on every tick (`agronomy.ts:640-651`). Agronomy is a canonical tick system (`lat.md/simulation.md#Tick ordering`), so the check is live in all 1460 ticks/year, including owner-only farms.
- It is guarded to tiled, unblocked fields with no pending repair (`:85-97`), rolls on a dedicated stream (`:105-112`), deduplicates the notice (`:115-128`), and emits the auto repair work order (`:141-154`).
- `drainage` state is written back to the field (`agronomy.ts:806-814`), and daily tile drainage feeds soil water through `tileDrainageForSoilWater` (referenced by `lat.md/environmental-systems.md#Environmental readiness integration`).

## What is broken / missing for an agent

- The roll is keyed by `yearIndex*365 + day` and field id, so all four phases of a day share the same draw — at most one blowout per field/day, which is fine — but the probability is evaluated four times, which is wasted work and can emit multiple work orders if notice dedupe is bypassed.
- `src/farmbench/engine/agronomy.ts.new` is still present and contains a stale copy of the blowout block with the old `precipMm/4` soil update; it is not an import target. Several tile helpers remain uncalled (`waterwayConveyanceShare`, `decayTileCondition`, `tileAnnualMaintenanceCents`, `waterwayAnnualMaintenanceCents`), so no annual maintenance decay or waterway upkeep is live.

## How to fix

Gate the blowout roll to `phase === 'night'` (the weather day is already resolved) and delete `agronomy.ts.new`. Wire `decayTileCondition` and `waterwayAnnualMaintenanceCents` into the night pass so unmaintained systems degrade and the repair decision has a recurring cost.

**Docs:** `lat.md/simulation.md#Tick ordering`, `lat.md/land-water.md#Drainage`.
