# Gate 2 — Immediate and stateful (combines and headers)

The first material effect changes persisted combine, header, order, field, lot, storage, safety or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Harvest completion writes lots, loss and dockage immediately | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` |
| Registration/availability | Combine loss from settings enters the lot at creation | `src/farmbench/engine/harvest.ts#combineLossFromSettings` |
| Handler | Moisture-coupled loss reads field moisture truth | `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `#moistureCoupledHarvestLossPct` |
| Engine mutation | Harvest-to-inventory creates deterministic lots | `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Scheduler/Night caller | Fire damage and spill recording mutate machine state | `src/farmbench/engine/machinery.ts#applyMachineFireDamage`, `#recordMachineSpill` |
| Persisted state | Grain tank load and structureId persist on lot/storage | `MachineState.grainTankBu`, `grainTankCapacityBu`, lot `storageStructureId` |
| Observation/alert | Stone bruise dockage and damage probability quantified per crop | `src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct`, `#stoneDamageProbability`, `#isStoneSensitiveCrop` |
| Recovery action | Downtime application persists harvest delay | `src/farmbench/engine/harvest.ts#applyHarvestDowntime` |
| Buyer/disposal gate | Harvest refusal/mismatch gates read persisted pairing truth | `src/farmbench/engine/harvest.ts#headerMismatchAtOrder` |
| Ledger/NAV settlement | Fuel burn with reserve floor mutates litres | `src/farmbench/engine/machinery.ts#machineFuelBurnL`, `#fuelBurnAgainstReserve`, `#FUEL_TANK_RESERVE_L` |

Verdict: Holds.
Evidence class: source-verified.
