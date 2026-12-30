# 05 — Fertility

**Stage question:** do `heatFertilityFactor`, `conceptionProbability` and the gestation-loss path actually see ambient heat on every reproduction route?

## What works

- **The fertility curve is published and live.** `heatFertilityFactor` (`src/farmbench/engine/livestock-ration.ts:886`) uses the shared NWS THI with `HEAT_BANDS.fertilityOnsetC = 27` and `fertilityFloorC = 38`, floor `0.5`. `conceptionProbability` (`:532`) multiplies the semen SKU baseline by heat-detection quality, nitrogen-tank state and `heatFertilityFactor(tMaxC, rhPct)`.
- **The breed tool applies heat and humidity.** `registry-livestock-husbandry.ts:448-465` reads `weatherForRunDay`, passes `tMaxC` **and** `rhPct` into AI and natural `conceptionProbability`, and returns `conceptionProbability` and `tMaxC` in the result data.
- **Pregnancy loss is live on the Night tick.** `advanceHerdGestation` (`livestock-breeding.ts:241`) calls `gestationLossProbability(herd, context.tMaxC, context.rhPct)` at calving (`livestock-tick.ts:787-792` passes both). `gestationLossProbability` (`livestock-breeding.ts:365`) adds `thiConceptionPenalty(tMaxC, rhPct)` (capped at `0.15`) to condition/health/disease risk; `thiConceptionPenalty` (`:354`) uses the same `heatFertilityFactor` curve.
- **Timed AI resolves on the Night pass.** `advanceReproductionNight` (`advanced-reproduction.ts:252`) is live; it reads `weatherForRunDay` for the protocol's `aiDay` (regime-aware) and calls `syncProtocolConception` (`livestock-genetics.ts:879`) to get a probability before rolling on `breeding.conception`. The suspected dead reproduction path is not dead.
- **`runtime-probed` values** (direct function probe; standard semen, observed heat detection):

| tMax / RH | `heatFertilityFactor` | conception (both) | conception (tMax only) | `gestationLossProbability` |
|---|---|---|---|---|
| 25 / 50% | 1.000 | 0.680 | 0.680 | 0.010 |
| 32 / 50% | 0.767 | 0.522 | 0.522 | 0.080 |
| 32 / 85% | 0.567 | 0.386 | 0.522 | 0.140 |
| 35 / 85% | 0.500 | 0.340 | 0.430 | 0.160 |
| 41 / 37% | 0.500 | 0.340 | 0.340 | 0.160 |

## Broken or missing for an AI agent

1. **High: timed-AI Night path drops relative humidity.** `advanceReproductionNight` calls `syncProtocolConception({ args: {}, tMaxC: aiWx.tMaxC, ... })` (`advanced-reproduction.ts:300-304`) and `syncProtocolConception` has no `rhPct` input. `conceptionProbability` therefore falls back to `HEAT_REFERENCE_HUMIDITY_PCT = 50`. On a humid 35 °C / 85% RH day the timed-AI path uses `0.430` where the direct `breed` tool uses `0.340` — a 0.09 absolute overstatement. This is exactly the "heat-fertility authorities disagree across reproduction paths" caveat.
2. **Fertility heat starts at 27 °C but the warning flag starts at 32 °C.** `heatStressDanger`, `thermalThreshold` and the layer/feedlot/broiler heat-window alerts are anchored to 32 °C. Conception risk is already reduced at 28–31 °C while the agent's dashboard says `heatDanger: false` and no alert fires.
3. **No conception estimate on the timed-AI tool surface.** `schedule_sync_protocol` returns cost/id and `get_advanced_reproduction_status` returns protocol records and `pending` count only (`src/farmbench/tools/registry/advanced-reproduction.ts:91-148`). The agent cannot see the heat-adjusted probability for a booked protocol; it only sees the result at Night.
4. **`gestationLossProbability` prices the calving day, not the conception day.** The tick passes the current day's `runWx` into `advanceHerdGestation`, so a pregnancy is lost based on the heat on the day it would calve, not on the heat of the service or early gestation. This is a modelling choice worth documenting; as written, "heat fertility" is a service-day and calving-day effect only.
5. **Humidity is optional in `conceptionProbability`.** A caller that omits `rhPct` silently gets the 50% reference curve rather than a warning. Every current caller except timed AI passes it, but the default hides the omission.

## How to fix

- **Thread humidity into `syncProtocolConception`.** Add `rhPct?: number` to its input in `src/farmbench/engine/livestock-genetics.ts:879`, pass it through to `conceptionProbability`, and pass `rhPct: aiWx.relativeHumidityPct` from `src/farmbench/engine/advanced-reproduction.ts:300`. Add a test pinning `advanceReproductionNight` and the direct `breed` tool to the same probability on a humid day.
- **Align the heat warning with fertility onset.** Use `HEAT_BANDS.fertilityOnsetC` (27 °C) for a `fertilityHeatRisk` flag/alert on breeding herds (or at least lower the warning threshold for herds that are `breedingReady`).
- **Publish expected conception** for pending sync protocols in `get_advanced_reproduction_status`, using the same weather call and the same `conceptionProbability` inputs.
- **Document the calving-day heat rule** or move part of the `thiConceptionPenalty` into the conception-day draw if the design intent is early-gestation heat loss.
- **Require `rhPct`** in `conceptionProbability` or raise a test guard when a caller omits it.

## Evidence

- `source-verified`: `src/farmbench/engine/livestock-ration.ts:532-567`, `:886-916`; `src/farmbench/engine/livestock-breeding.ts:241-386`; `src/farmbench/engine/livestock-genetics.ts:879-916`; `src/farmbench/engine/advanced-reproduction.ts:252-353`; `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:448-682`; `src/farmbench/engine/livestock-tick.ts:787-793`.
- `runtime-probed`: `probe-fertility` table above.
- `runtime-observed`: tool result shape for `breed` (`conceptionProbability`, `tMaxC`); `get_advanced_reproduction_status` surface.
- Design recall: `lat.md/livestock-systems.md#Genetics and breeding`, `lat.md/livestock-systems.md#Advanced reproduction`, `lat.md/nutrient-herd-detail.md#Body condition and hazards`.

