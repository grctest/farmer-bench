# Stage 3 — Best and worst yard conditions

**Stage verdict: Partially functional**

The wear/fuel multipliers and the refusal codes are real and live, but the yard-pad and feed-condition inputs to `mix_tmr` are **caller-declared** (`padWaterFraction`, `padTemperatureC`, `trafficOverride`, `silageFrozen`, `haySoaked`) with no state-derived ground truth. The consequences are recorded on the ration lot, so a forced job is a disclosed choice — but the bad conditions are not simulated states and an agent can declare perfect conditions to avoid every penalty.

## Complete trace

| Element | Current reality | Evidence class / source symbol |
|---|---|---|
| Wear multiplier | `weatherWearMultiplier` = mud 2.5, frozen 1.6, base 1, ×forced 1.5 when `trafficOverride`. | source-verified — `engine/machinery.ts#weatherWearMultiplier`, `MUD_WEAR_MULTIPLIER`, `FROZEN_WEAR_MULTIPLIER`, `FORCED_WORK_WEAR_MULTIPLIER`. |
| Fuel uplift | `terrainFuelUplift` = mud 0.15, frozen 0.05, +forced 0.10, consumed in `mix_tmr`'s `machineFuelBurnL`. | source-verified — `engine/machinery.ts#terrainFuelUplift`; `tools/registry/inputs.ts` lines 960–965. |
| Cold wear | `COLD_WEAR_MULTIPLIER = 4` (freezing) vs 0.5 mild, applied to `applyMachineWear`. | source-verified — `engine/machinery.ts#COLD_WEAR_MULTIPLIER`; `inputs.ts` line 997. |
| Refusal codes | `FEED_FROZEN`, `FEED_SOAKED`, `PAD_UNTRAFFICABLE` returned when bad conditions are declared without `trafficOverride`; `trafficOverride` converts them into a priced, recorded consequence. | source-verified — `tools/registry/inputs.ts` lines 913–946. |
| Recorded consequence | `tmrMix.pad` and `frozenSilage`/`soakedHay` persisted on the ration lot; `buildObservation.tmrMixing` publishes `frozenFeedCount`, `untrafficablePadCount`, per-lot pad fields and `enablingTool: 'mix_tmr'`. | source-verified — `inputs.ts` lines 1110–1121; `engine/observe.ts#buildObservation` lines 4027–4053. |
| Field-work parity (no wagon) | For scheduler work orders, frozen fields are paused (`frozenPaused`) rather than worn, and `trafficOverride` is engine-enforced from state; this is the field path, not the yard pad. | source-verified — `engine/machinery-system.ts` lines 275–304; `engine/scheduler/machine-capability.ts`. |
| **Gap** | No persisted yard-pad or feed-condition state exists for the TMR decision; all five condition inputs come from caller args and there is no weather/soil-derived fallback. | source-verified — `tools/registry/inputs.ts` schema lines 633–643 and handler lines 889–912. |

## Evidence matrix

| Claim | Class | Result |
|---|---|---|
| `weatherWearMultiplier` applies 2.5/1.6/1.5 | source-verified | Pass |
| Bad conditions are refused unless forced; forced consequence recorded | source-verified | Pass |
| Agent sees pad/feed condition state before committing | source-verified | **Fail** — no state authority; caller-declared only |
| Worst conditions are simulated states | source-verified | **Fail** (TMR-PAD-CONDITIONS) |

## Stage findings

- **TMR-PAD-CONDITIONS (Medium, Open).** `mix_tmr` trusts caller labels for pad water/temperature/`trafficOverride` and frozen/soaked feed. The agent can bypass all mud/frozen wear and fuel penalties by declaring benign values, and `buildObservation.tmrMixing` reports only what the caller declared. Fix: derive pad water/temperature from `weatherForRunDay`/persisted pad state, source feed-frozen/soaked from lot stamps, and echo caller labels in `ignoredArgs`. Regressions in `findings-and-fixes.md`.

Back to [README index](README.md).
