# Stage 9 — Harvest execution and quality grading

Checks header scope, combine settings, loss/dockage, integer lot minting, rollback and the oilseed grading path for canola.

## Persona question

Does a calibrated combine with a canola-covering header produce a bounded, graded, integer-bushel lot, and do rejected orders roll back instead of minting a lot?

## Evidence matrix

| Material claim | Class | Source symbol(s) | Status |
|---|---|---|---|
| `checkMachineConfigure` / `headerCoversCrop` gate harvest | source-verified | `engine/machinery.ts#checkMachineConfigure`; `engine/scheduler/machine-capability.ts:56`; `tools/registry/machinery-configure.ts:125`, `registry-work-order-activation.ts:837`; `equipment.json:676-683` canola in `grain_header_20ft` scope, fleet `:907` | Pass |
| `combineLossFromSettings`, `crackedGrainDockPct`, `applyCombineLoss` wired | source-verified | `harvest.ts#combineLossFromSettings:189`; `crop-completion.ts:995-999`; `machinery.ts#crackedGrainDockPct`; `machinery-system.ts:789`, `:298` | Pass |
| `headerMismatchOutcome` / `rockIngestionOutcome` wired | source-verified | `harvest.ts#headerMismatchOutcome:280`, `#rockIngestionOutcome:343`; `harvest.ts#harvestToInventory:430-456`; `crop-completion.ts:1003-1019` | Pass |
| Integer bushels, safe-cents value, 13% severe gate, grade persisted | source-verified | `harvest.ts#harvestToInventory:418-476`; `market-system.ts:1061-1072` | Pass |
| Nutrient export reconciled against soil pool | source-verified | `crop-completion.ts:873-879` `settleCropNutrientsAtHarvest`; `crop-nutrients.ts` caps export | Pass |
| Rejected work rolls back, no phantom lot | source-verified | `crop-completion.ts:756-762,788-794` throws on mismatch/premature harvest; dispatcher `invokeBatch` transaction (`tools.md#Dispatcher sessions`) | Pass |
| 60 bu/ac ceiling bounds the lot | source-verified | `canola.json:59-62`; `yieldPotential` uses `populationFactor` (0.65 not applied) and cumulativeQuality ≤1 | Partial (CAN-05) |
| Oilseed (not grain) grading path used | source-verified | `crop-quality.ts#grainTestWeightBand:868-870` requires `handling_class==='grain'`; canola profile is `oilseed` (`grain-handling.json:139`) → 56 lb/bu fallback | **Fail (CAN-03)** |

## Full trace

- **Public tool/action + schema:** `configure_machine` (keys `machineId`, `headerId`, `cropId`, `concave`, `fan`, `groundSpeed`, `sieveOpening`, `cylinderConcave`, `rotorSpeed`), `harvest_field`, `activate_work_order`, `manage_harvest` (grain cart/crew/straw), `get_field_status`, `sample_lot`.
- **Registration/availability:** `tools/registry/machinery-configure.ts`, `registry-work-order-harvest.ts`, `registry/harvest-logistics.ts`; `TOOL_REGISTRY` uniqueness.
- **Handler:** `createHarvestWorkOrder` checks header scope and settings; `applyHarvestCompletion` requires operation `'harvest'`, acres match, crop match, maturity; builds `baseLot` via `harvestToInventory` with `combineLossApplied: true`.
- **Engine mutation:** combine rotor loss reduces `combineQuantityFactor` (`:999`); cracked>8% downgrades to `sample` (`:1148`); rock ingestion applies machine downtime (`:1011-1019`); header mismatch applies loss/dockage inside `harvestToInventory`; nutrient export debits soil (`:873`); field history appended (`:1286-1302`).
- **Scheduler/Night caller:** `scheduler/index.ts` posts fuel/wear and gates completion; market Night pass stores/ages lot.
- **Persisted state + invariants:** `state.inventory` lot with integer `quantity` and safe-integer `valueCents`; `state.machinery.machines` downtime; `state.ledger` rock-damage posting (`:1321`); `state/invariants.ts:370-420` and `:807` (unique lot ids).
- **Observation/alert:** `get_field_status` publishes compaction/stone/lime at harvest; `harvestReport` records yield, quality history, rotor/cracked/shatter/crust percentages, `beeHazardLoss`, `phiViolated`, `rockIngestionDowntimeDays` (`:1185-1237`).
- **Ledger/NAV settlement:** rock damage posts `equipment`/`cash` (`:1321-1324`); graded lot `valueCents` enters NAV inventory; sale posts cash via `settledLotPriceCents`.
- **Exact symbols:** `harvest.ts:189,280,343,418`; `crop-completion.ts:743,873,995,1003,1148,1152,1286,1321`; `machinery-configure.ts:125,143`; `machine-capability.ts:56`; `crop-quality.ts:864`; `equipment.json:676-683,907`.
- **Evidence class:** source-verified; no dispatcher probe.

## Seven gates

| Gate | Verdict | Why |
|---|---|---|
| Exposed | Pass | Configure/harvest/activation tools with full schemas. |
| Reachable | Pass | Canola-covering header in opening fleet; bind or queue. |
| Executed | Pass | Completion mutates lots, machines, soil, history. |
| Effective | **Fail** | Oilseed test weight replaced by grain fallback; stand deficit ignored. |
| Observable/recoverable | Pass | Rejections throw with specific messages; no lot minted. |
| Settled/durable | Pass | Ledger, inventory and history persist. |
| Repeatable/economical | Partial | Repeat harvest works but grade/ceiling are mispriced for canola. |

## Stage verdict

- Technical support: **Partial** — execution plumbing sound; grading path mis-keyed.
- Economic viability: **Not verifiable** — source-only.
