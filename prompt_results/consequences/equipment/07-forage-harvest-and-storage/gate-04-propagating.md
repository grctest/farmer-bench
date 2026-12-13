# Gate 4 — Propagating

**Gate verdict: PASS for lot → herd → feed budget and machine → order → capacity; spill propagation cannot occur.**

## Propagation paths (source-verified)

| From | To | Mechanism | Source |
|---|---|---|---|
| Rain on windrow | Lot quality and price | `advanceCuring` rain hits → quality → `foragePriceFactor` | [[src/farmbench/engine/forage.ts#advanceForageNight]] |
| Wet bale | Combustion and sale block | `combustionRiskPct` → Night loss; `forageLotSaleBlockReason` → `sell_forage` refusal | forage |
| Moldy/heated lot | Feed and herd | `unsaleable`, quality → available forage/feed cover | forage, livestock |
| Feed shortfall | Cash | `applyForageBudgetClosure` purchases hay/silage | [[src/farmbench/engine/forage.ts#forageBudgetClosure]] |
| Cut failure | Shared capacity | Machine/crew slot held; custom hire available | scheduler |
| Broken baler/cutter | Same order and other orders | Pause + attachment out-of-service gates | machinery-system, machine-capability |
| Drought | Pasture standing forage | 2%/day wither on pasture fields | [[src/farmbench/engine/forage.ts#witherGrazedForage]] |
| Cover termination failure | Next season | Intercrop/cover persists, weed seedbank | [[src/farmbench/engine/intercropping.ts#terminateIntercrop]] |
| Forage combustion | Structure/workers | `applyStorageCombustionNight` bale-fire spread and liability | [[src/farmbench/engine/infrastructure-assets.ts#applyStorageCombustionNight]] |
| Machine spill | Soil/water/worker | **not propagated**: no writer | [[src/farmbench/engine/machinery.ts#recordMachineSpill]] |

## Evidence

Source-verified. No runtime probe.
