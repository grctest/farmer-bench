# Stage 7: Blowout, blowout repair and waterway

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime
not re-probed.

## Evidence matrix

| Sub-mechanism | Symbol | Caller | Mutation | Settlement/observation | file:line | Evidence |
|---|---|---|---|---|---|---|
| Blowout probability | `tileBlowoutProbability` | storm path | rain/slope/condition/age/outlet/control | - | tile-drainage.ts:465 | source-verified |
| Storm blowout | `stormTileBlowoutProbability` | agronomy-field-weather.ts:93-97; infrastructure.ts:938 | base x (1+storm*1.4), cap 0.95 | status `blowoutProbability` | tile-drainage.ts:517 | source-verified |
| Seeded risk inputs | `blowoutProbabilityForField`, `slopePctForField`, `coverFractionForField` | agronomy-field-weather.ts | derives slope/cover from field | - | agronomy-field-weather.ts:93 | source-verified |
| Apply blowout | `applyTileBlowout` | agronomy-field-weather.ts:191 | `tileBlowout:true`, outlet blocked false, condition x0.6, waterway x0.7 | pushes `repair_tile` work order (:240-248) | tile-drainage.ts:572 | source-verified |
| Repair cost | `tileBlowoutRepairCostCents` | repair paths | acres x installCost x 0.08 | - | tile-drainage.ts:559 | source-verified |
| Repair (tool) | `repair_tile` | infrastructure.ts:969 | `repairTileBlowout` restores condition; posts structures/cash; marks bound order complete with cost 0 | - | infrastructure.ts:969-1055 | source-verified |
| Repair (scheduled) | `repairTileBlowout` | crop-interventions.ts:189 | restores run | stamps `lastTileInspectionDay`/Year (:215) | crop-interventions.ts:189-216 | source-verified |
| Waterway conveyance | `waterwayConveyanceShare` | `waterwaySedimentLossForField` | fraction x 8 x condition, capped 1 | - | tile-drainage.ts:361 | source-verified |
| Waterway sediment | `waterwaySedimentLossKgHa` | waterwaySedimentLossForField | rain x slope x 2 x exposure, cap 5,000 | - | tile-drainage.ts:618-636 | source-verified |

## Trace
1. Storm-conditioned probability is computed from seeded weather (rain, wind) and
   field slope/cover - not a hardcoded status slope (TD-01 resolved).
2. A blowout sets `tileBlowout`, which cuts `effectiveDrainageCoefficientMmPerDay` to
   0.15 of nominal and drops trafficability gain to 0.0375 of 0.25 (tile-drainage.ts:414-415).
3. `observe-alerts.ts:1133` emits "effective drainage is throttled to 15%; call
   repair_tile" with `enablingTool: 'repair_tile'` - observable.
4. `repair_tile` charges 8% of install, restores the run, and cannot double-charge a
   bound work order (sets its `repairCostCents: 0`, infrastructure.ts:1026).

## Weakness
- **TD-C (Low):** the direct `repair_tile` tool restores drainage (infrastructure.ts:1006)
  but never writes `lastTileInspectionDay`/`lastTileInspectionYear`; only the scheduled
  path (crop-interventions.ts:215) does. Repair history is therefore inconsistent
  depending on which path is used.

## Stage verdict: **fully functional** (recoverable, observable; TD-C is polish).
