# Stage 2 — Threshold table

Question: does `spatialNutrientSprayThresholdTable` match the legacy whole-field burn triggers, and is it the single authority the scalar path actually uses?

## Table vs constants (probe 2)

`spatialNutrientSprayThresholdTable()` (`src/farmbench/engine/spatial-nutrients-spray-health.ts:117`) returns 12 rows built from the exported constants. Probe 2 captured them:

| Row | Value |
|---|---|
| N burn trigger | `soilN/totalN > 1.4` |
| N burn curve | `max(0.3, 1-(ratio-1.4)*0.25)` |
| P/K burn trigger | `soil/total > 25 && soil > 1500 kg/ha` |
| P/K burn curve | `max(0.7, 1-(ratio-25)*0.05)` |
| Liebig quality | `min(N,P,K sufficiency) × burns × fruit-set` |
| Spray damage trigger | `deposit/labelMax > 1.5` |
| Spray damage curve | `min(0.7, prior + (over-1.5)*0.4 + largeWeedPenalty)` |
| Deposit | `rate × (1+calibErr) × setupFactor × (1-driftLoss)` |
| Sub-label share | `0.85 of label max` |
| q_day close | `Π Qc^sc at Night only; zone=cell-mean; field=zone-weighted` |

Constants (probe 2 `constants`): `N_BURN_RATIO_TRIGGER 1.4`, `N_BURN_FLOOR 0.3`, `N_BURN_SLOPE 0.25`, `PK_BURN_RATIO_TRIGGER 25`, `PK_BURN_FLOOR 0.7`, `PK_BURN_SLOPE 0.05`, `PK_BURN_MIN_SOIL_KGHA 1500`, `SPRAY_OVER_RATE_TRIGGER 1.5`, `SPRAY_BURN_SLOPE 0.4`, `SPRAY_DAMAGE_CAP 0.7`.

## Is it the single authority?

Yes for the burn curve:

- `burnFactorsForSoil` (`spatial-nutrients-spray-health.ts:259`) is the one implementation. It is imported by:
  - the legacy scalar wrapper `applyCropNutrientUptake` (`src/farmbench/engine/crop-nutrients.ts:284`);
  - the per-cell kernel `nutrientCellTick` (`src/farmbench/engine/spatial/kernels.ts:160`);
  - the Night burn receipt `burnReceiptForZones` (`src/farmbench/engine/spatial/grid-tick.ts:1284`);
  - the zone helper `applyCropNutrientUptakeToCell` (`spatial-nutrients-spray-health.ts:400`).
- The scalar and cell paths therefore cannot drift on the N/P/K thresholds. Probe 2 confirms `burnFactorsForSoil` fires at exactly 1.4× (burn 1 at the trigger, 0.875 at 1.9×) and the P/K absolute floor gates at 1500 kg/ha.

## Where the table is published

Only in the local dashboard session view: `src/_elysia/app/src/sessions/observation.ts:8100` calls `spatialNutrientSprayThresholdTable()` and serves it as the `thresholds` field of a spatial view.

No tool in `src/farmbench/tools/` imports the module's functions — only two type-only imports exist (`work-order-label-checks.ts:21`, `observability-variable-rate.ts:2`). Probe 1 searched all 526 tool names/descriptions: there is no threshold tool, and the only tool text containing "burn" is `get_supply_shocks` (about fuel burn). The closest agent-visible statement is one advisory line on `get_small_grain_n_recommendation` (`tools/registry/observability.ts:2438`): "Over-application incurs burn" — no numbers.

So the table is a **parallel, agent-invisible publication**: the numbers are documented in `lat.md` and published to the dashboard session, but the agent cannot call any tool to retrieve them.

## Two concrete mismatches

1. **Spray cap divergence.** `SPRAY_DAMAGE_CAP` was raised to `ZONE_STRESS_CRITICAL_LEVEL = 0.7` (table row prints `min(0.7, …)`), but the per-cell kernel `sprayDepositCell` (`spatial/kernels.ts:206`) hard-codes `Math.min(0.5, (deposit - 1.5) * 0.4)` and does not import the constants. Probe 2: at 2× label both return 0.20; at 3× label the zone helper returns 0.60 and the cell kernel returns 0.50 (`equal: false`). `lat.md/spatial-internals.md#Cell nutrient and spray health` still documents the cap at 0.5.
2. **`qDayForCell` default sensitivities.** `qDayForCell` (`spatial-nutrients-spray-health.ts:1182`) defaults to uniform 1/6 weights, whereas the live close uses `DEFAULT_SENSITIVITIES` (`spatial/kernels.ts:324`: water 0.25, nutrient 0.2, thermal 0.2, pest 0.15, physical 0.1, management 0.1). `qDayForCell` has zero live callers (`05-live-callers.md`), so the divergent default is a trap for a future caller.

## Verdict for this stage

The table is an accurate mirror of the live constants for N/P/K. It is **not reachable by the agent**, and the spray row has already diverged from the per-cell kernel. Fix: see **F1** and **F4**.
