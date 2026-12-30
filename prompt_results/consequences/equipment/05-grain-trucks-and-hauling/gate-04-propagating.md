# Gate 4 — Propagating

**Status: Partially met (source-verified).** The truck → order → elevator → buyer/ledger chain and the truck-slot →
combine/bin chain propagate. Two required spread paths are absent: haul-release grain spill does not reach
road/water/soil, and trailer-bed carryover never reaches a buyer downgrade.

## Spread paths that exist

| From | To | Mechanism | Symbol |
|---|---|---|---|
| One truck down | shared truck capacity (second truck slot) | `capacityResourcesForState` counts only `isTruckMachine` units; scheduler dispatch skips unusable machines; all haul orders queue or bind the surviving truck | `scheduler/capacity.ts#capacityResourcesForState`, `#isTruckMachine` |
| Truck breakdown | bound order pause + `paused_operator` alert + `repair_machine`/`activate_work_order` naming | `pauseWorkOrder`, `observe-alerts.ts` machine-breakdown alert | `scheduler/index.ts`, `observe-alerts.ts` |
| Breakdown | operator/worker | machine `outOfService`, `readyTick` blocks any order bound to the unit | `createMachinerySystem` |
| Wet grain delay | co-stored bin mates | `coStoredContagionUplift`, `CO_STORAGE_CONTAGION_SHARE`, `applyCoStoredRiskIndexesNight` | `drying.ts` |
| Bin contamination | every buyer outlet | `storagePestBuyerGate` blocks haul/sale; `storageQuality`/`grade` carried on the received lot `L-<order.id>-ELEV` | `storage-logistics.ts`, `crop-haul.ts#applyHaulWorkOrder` |
| Hauled lot quality | elevator settlement | received lot carries moisture, grade, `storageQuality`, DON, germination, bruise, bird damage, `harvestReport`, `wetHoldingHours`, `dryingFeePaidCents`, `originStructureId` | `crop-haul.ts#applyHaulWorkOrder` |
| Driver exclusion | truck job | `operatorQualifiedForOperation` false → dispatch skips, order stays queued | `scheduler/index.ts#operatorQualifiedForOperation` |
| Fuel dry | order pause + `refuel` notice | `fuelBurnAgainstReserve(...).dry` → `pauseWorkOrder('operator', 'machine refuel — tank dry')` | `machinery-system.ts` |
| Fire | field/worker/pivot exposure + cleanup | `settleMachineFireLoss`, `settlePivotFireExposure`, `settleMachineFireCleanup` | `machinery-system.ts`, `emergency-response.ts` |

## Spread paths that do **not** exist

- **Haul spill → road/water/soil/worker**: `recordHaulSpill` writes a `waste.spills` record but has **no live
  caller** (F-01). There is therefore no road/water/soil spread, no containment obligation, no reporting violation
  from a haul incident. Only breakdown-attached machine spills spread (`machineSpillSpreadShare` +
  `spreadFieldId` / `spreadImplementId` / `workerExposed` attribution inside `settleMachineSpills`).
- **Trailer-bed carryover → buyer downgrade**: `TRAILER_CARRYOVER_DOCK_RATE` (0.02) is declared in `crop-haul.ts`
  but never read; `trailerCarryoverBlocked` never fires because `extendedSystems.trailerBeds` is never seeded
  (F-02). The 2% carryover dock cannot reach a buyer.
- **Combine/bin starvation from truck loss**: capacity is shared but there is no bin-full gate on haul; a bin can
  hold grain while the truck is down, and the only consequence is the wet-holding clock, not a combine block
  (combine `grainTankCapacityBu` is a separate gate).

## Cross-entity observations

- Received lot id `L-<order.id>-ELEV` (`haulReceiptLotId`) is the deterministic join key between the haul order,
  freight ledger row, handling-fee ledger row, elevator ticket and the later `settle_elevator` posting, so buyer
  refusal and disposal can be traced to one source lot (`effectData.lotId`).
- Buyer standing is shared across outlets through `getBuyerStanding` / `buyerStandingKey`, so a missed elevator
  window lowers the same counterparty standing used by spot/direct/forward pricing.

Evidence class: **source-verified**.
