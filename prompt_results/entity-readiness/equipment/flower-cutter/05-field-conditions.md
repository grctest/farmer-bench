# 05 — Best and worst field conditions

## Verdict for this stage

**Fully functional** on the source path (not runtime-probed).

## Evidence matrix

| Check | Source symbol | Result | Evidence |
|---|---|---|---|
| Weather wear multiplier | `machinery.ts#weatherWearMultiplier` (line 166) | muddy waterFraction ≥ 0.85 → 2.5×; frozen < 2 °C → 1.6×; trafficOverride → ×1.5 | source-verified |
| Terrain fuel uplift | `machinery.ts#terrainFuelUplift` | 0.15 muddy / 0.05 frozen / +0.10 forced | source-verified |
| Grounded gate | `machinery.ts#machineGrounded` (line 767) | condition < 40 → grounded | source-verified |
| Rate scaling | `machinery.ts#machineWorkRateFactor` (line 362) | 0 below 40; 0.8–0.9 in 40–69; 1.0 at 70+ | source-verified |
| Trafficability at booking | `registry-work-order-harvest.ts` | `!field.trafficable && !trafficOverride` → `FIELD_NOT_TRAFFICABLE` | source-verified |
| Frost gate | `harvestFrostOutcome` / `harvestFrostRefusal` | refuses unless override; override stamps quality risk | source-verified |
| Bloom/cut window gate | `flowerHarvestReady` + `flowerCutWindowAllows` (`flower-contract.ts:138,155`) | requires `stage === 'flowering'`, inside catalog window, cuts < expected | source-verified |
| Weather context to wear | scheduler `workOrderFuelBurnL` / `weatherWearMultiplier` via `forcedWorkWeatherContext` | passes soil water + temperature | source-verified |
| Cooler requirement at cut | `flowerCoolingGate` (`infrastructure-assets.ts:464`) | harvest completion requeues with `COOLING_REQUIRED` if no serviceable cooler | source-verified |
| Baseline observation | `harvest` gate outcome | trafficability, window, frost and hand-labour coverage exposed to caller | source-verified |
| Rain damage / bloom risk | crop-quality / flower-quality paths | rain and droop feed grade; heat rule from `FLOWERING_HEAT_RULES` | source-verified |

## Best vs worst

- **Best:** trafficable dry block, `flowering` stage, inside a `cut_flowers` cut
  window, cool dry forecast, serviceable cooler, no frost. Wear ×1, rate ×1,
  no overrides, `flowerHarvestReady` true.
- **Worst:** saturated soil (wear ×2.5), frozen ground (×1.6), forced pass (×1.5),
  untrafficable without override (refused), frost (refused or quality risk),
  rain on open blooms (quality/droop), bloom outside window (`CROP_NOT_MATURE`/
  window block), no cooler (`COOLING_REQUIRED`).

## Trace

1. `harvest_field` calls the shared `harvestGateOutcome`: checks trafficability,
   dated window, frost and hand-labour coverage. Each blocking gate returns a
   specific code (`FIELD_NOT_TRAFFICABLE`, `CROP_NOT_MATURE`, frost gate).
2. Completion re-checks the flower window (`flowerHarvestReady`) and
   `flowerCoolingGate`; a closed window or missing cooler keeps the order queued
   with the stand intact.
3. Wear/fuel use the persisted soil `waterMm` (waterFraction) and temperature via
   `weatherWearMultiplier` → `applyMachineWear`; the rate factor is applied at
   dispatch (`machineWorkRateFactor`).
4. `buildObservation` publishes the observation but the bloom-window detail is not
   there (see FC-F6 in stage 11).

## Proposed regression scenarios

- **Positive:** flower stand, dry trafficable field, good forecast, cooler built,
  `flowering` inside window → harvest succeeds.
- **Negative:** same but `field.trafficable=false` and no override → refused with
  `FIELD_NOT_TRAFFICABLE`, stand intact, no lot.
- **Wet stand:** forced pass must raise wear/fuel via 2.5× / +15% and still settle
  a grade-downgraded lot.
