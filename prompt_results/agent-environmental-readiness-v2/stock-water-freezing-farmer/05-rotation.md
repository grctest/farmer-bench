# Stage 5 - Rotation

Design basis: `lat.md/livestock-systems.md` (rotation/grazing water-freeze gates), `lat.md/land-water.md#Water operations`.

## What works (source-verified)

- `src/farmbench/engine/grazing.ts#rotationGate` (lines 474-509) is the shared verdict for the tool and the observation: fence down refuses (`FENCE_DOWN`), frozen unheated water refuses (`WATER_FROZEN`) at freeze >= 0.5, then rest days refuse (`PASTURE_REST_REQUIRED` with `restDaysShort`).
- `checkRotation` (lines 512-537) delegates to the gate with the paddock's own `waterHeated`, and `grazePaddock` (lines 256-321) scales forage demand by `paddockWaterShare` (1 - freeze*0.9), so a partly frozen paddock really feeds less.
- `rotate_pasture` and `graze_paddock` (`tools/registry/housing.ts`) derive `tMinC` from state via `paddockTMinC` (lines 71-85) and echo a caller-supplied `tMinC` as `ignoredArgs`; the caller cannot lie about temperature in the normal tool path.
- The nightly rest clock (`advancePaddocksNight`, `grazing.ts` lines 388-455) increments rest and regrows pasture, so a frozen paddock can be rested and recovered.

## Gaps for an agent

- `paddockTMinC` still ends in `?? 10` (`housing.ts` line ~83). With no invocation context the seed is `state.configId` (`'standard'` in the shipped scenario), i.e. weather for a *different* seed, not the run seed; if weather resolution fails the gate silently sees 10 C and never detects a freeze. `buildObservation(state)` without a seed (`runner/play.ts` line ~176, `validity/performance.ts` line ~176) still renders `tMinC` 10 in the paddock rotation readout (`observe-views.ts` line ~2281 -> line ~1062). In AI-mode tool calls the dispatcher supplies the run seed (`runner/dispatcher.ts` line ~1543), so the exact "always 10 C" claim is no longer accurate, but the silent fallback remains (finding SW-9).
- The gate is binary at a 0.5 freeze threshold: a paddock at 45% frozen (share 0.6) passes exactly like one at 0%. `PaddockState` has no water share field and the gate never sees `paddockWaterShare` (prior L1, finding SW-11).
- Paddock heating only affects the rotation gate and grazing demand; it does not count as trough heating for the herd intake path (finding SW-3).
- The observation readout does not publish `drinkableWaterShare`, only the binary rotation code (`paddockCleanReadout`), so an agent must call `check_rotation` to see the share.

## Verdict

**Functional in normal AI calls**: the gate reads state-derived weather and frozen water really blocks rotation, with a residual silent-fallback seam.
