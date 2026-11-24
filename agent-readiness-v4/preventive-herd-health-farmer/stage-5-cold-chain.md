# Stage 5 — Cold chain (v4)

## Intended behavior

`prompts/48` §3.5 requires vaccine-fridge power dependence and efficacy decay without power.

## Current state

**Works when the seam exists.** `advanceHerdWorkNight` warms a booked fridge when power is out (`src/farmbench/engine/herd-work.ts:304-342`) and `vaccineEfficacy` (`:363`) falls with excursions; in v3 a 6-day outage plus three nights took `fridgeTempC 4→16`, `fridgeExcursions 0→2`, `vaccineEfficacy 1→0.8`. Owner-only Night passes include the herd-work/fridge pass (`src/farmbench/engine/labor-system.ts:585-595,926-928`).

**Broken/missing — PHH-8 still-open.** `herdWorkFor` (`src/farmbench/engine/herd-work.ts:71-80`) returns a synthetic empty fridge on reads when `extendedSystems.herdWork` is absent and `advanceHerdWorkNight` early-returns, so a pure health-programme farmer never materializes or warms a fridge. There is no dedicated `manage_cold_chain` tool. The cold-chain-aware vaccination route is also bypassed by the programme path (PHH-3). Source-verified, runtime not re-probed in v4.

## Fix

Make the fridge an always-present seam or add `manage_cold_chain` (install/check/refuel) with `get_power_status`/`buy_automation` as recovery tools; route programme vaccination through efficacy (PHH-3).

## Verdict

Cold-chain physics is real but inaccessible to the persona that depends on it.
