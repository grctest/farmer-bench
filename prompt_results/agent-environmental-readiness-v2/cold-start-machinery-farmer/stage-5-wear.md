# Stage 5 — Wear

Question: is cold-season wear genuinely doubled rather than flat?

## Design intent

`lat.md/machinery-labor.md#Machinery wear` lists `applyMachineWear` and a winter wear multiplier; `lat.md/crops.md#Crop development` notes GDD only while trafficable, so winter work is a deliberate choice.

## What works (source-verified + runtime-probed)

- `src/farmbench/engine/machinery.ts#applyMachineWear` (`:232-255`) uses `wearPoints = min(5, hours * wearFactor * 0.1 * weatherWearMultiplier(weather))` and decrements condition through `withRecomputedResale` (`:244`).
- `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER = 2` (`:140`); `createMachinerySystem` sets `wearFactor = freezing ? COLD_WEAR_MULTIPLIER : 0.5` (`machinery-system.ts:382`), so a freezing working day accrues **4×** the non-freezing baseline wear points (2 vs 0.5), not merely 2× the `applyMachineWear` default. **Runtime-probed:** `COLD_WEAR_MULTIPLIER = 2`.
- `weatherWearMultiplier` (`:152-175`) adds frozen-ground 1.6× and forced-work 1.5× on top of the caller-supplied factor; **runtime-probed:** `weatherWearMultiplier({temperatureC:0}) = 1.6`, `weatherWearMultiplier({waterFraction:0.9,temperatureC:12}) = 2.5`.
- `machinery-system.ts:239-265` pauses active orders on frozen soil unless `trafficOverride`, so wear from frozen work is only booked when the agent deliberately forces it.

## What is broken / missing for an AI agent

- The "doubled wear" claim is ambiguous: the published `COLD_WEAR_MULTIPLIER` is 2, but in `createMachinerySystem` it replaces a 0.5 baseline, yielding 4× the wear points of a mild day. Observation shows `coldStartRiskPct` and `mudWorkHours` but not the applied wear multiplier, so an agent cannot reconcile condition loss with the advertised constant.
- `applyMachineWear` accepts `weather` but not an explicit `COLD_WEAR_MULTIPLIER`; the constant is applied by the caller, so direct tool/engine callers of `applyMachineWear` in a freeze see only `weatherWearMultiplier`'s 1.6×.

## How to fix

- Publish `appliedWearMultiplier` on the machine status row and document the 0.5→2 switch as a 4× seasonal delta.
- Move the cold decision inside `applyMachineWear` (or add a `coldWork` flag) so all callers share one authority.
