# Stage 5 - Wear and fuel

Question: does muddy or frozen work add real wear and fuel burn?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **Weather-driven wear is a real multiplier.** `weatherWearMultiplier` (`src/farmbench/engine/machinery.ts:218-241`) applies `MUD_WEAR_MULTIPLIER` 2.5 above the mud water fraction, `FROZEN_WEAR_MULTIPLIER` 1.6 below 2 C, and `FORCED_WORK_WEAR_MULTIPLIER` 1.5 on an override; `applyMachineWear` (`:301-330`) writes condition and resale with these and records `mudWorkHours`/`weatherWearDeltaPct`.
- **Cold work adds the 4x factor** against a 0.5 baseline (`src/farmbench/engine/machinery-system.ts:454-456`; `COLD_WEAR_MULTIPLIER` `machinery.ts:206`).
- **Fuel uplift is real and priced.** `terrainFuelUplift` (`machinery.ts:243-260`) adds mud 0.15 / frozen 0.05 / forced 0.1, and `workOrderFuelBurnL` resolves the field context for every progressed order (`machinery-system.ts:892-942`), so fuel cash includes terrain uplift.
- **Wear points are bounded** (`min(5, ...)`, `machinery.ts:308-311`), and the machine resale is recomputed at every write.

## What is broken or missing

1. **Condition wear and cash wear disagree.** The scheduler posts wear cash as `hours * tillageFactor * weatherWearMultiplier(weather)` where `weather` is resolved only for `trafficOverride` orders (`src/farmbench/engine/scheduler/index.ts:2477-2500`), while the machinery pass applies the mud/frozen multiplier to condition for every order from live soil. Normal muddy work therefore wears the machine 2.5x but books no weather uplift in `repairs` cash; forced work books it in cash and applies it again to condition (MT-04).
2. **The mud basis differs from the trafficability basis** - `waterMm / fieldCapacityMm` vs PAW fraction/WFPS (`machinery-system.ts:175-200`; `machinery.ts:229-232`; `soil.ts:464-474`) (MT-05).
3. **Header and implement paths use the same weather but different hazards**; a header's cutterbar hazard does not compose with the mud multiplier in a documented way.
4. **The multipliers are not published per order** - the agent sees only the aggregate `weatherWearDeltaPct` on the machine (MT-08).

## Fixes

- Resolve `workWeatherContext` once per progressed order in the scheduler and use it for cash wear and fuel, matching the machinery pass.
- Use the trafficability water metric for mud (or document the two metrics and their bands).
- Publish the per-order multipliers (`wearMultiplier`, `fuelUplift`, `terrainReason`) in the work-order result and the machine row.
