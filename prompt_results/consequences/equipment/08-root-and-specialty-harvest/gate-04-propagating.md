# Gate 4 - Propagating

Scope: real coupling paths must carry a single specialist failure into the
tractor, root cellar/cooler, other lots, fields, florist demand, workers,
contractors and shared capacity.

## Coupling paths (source-verified)

| Carrier | Path | Source symbol |
|---|---|---|
| Power unit <-> implement | Wear is applied to the working implement and the power unit; breakdown pauses the bound order; repair resumes the exact paused ids | `machinery-system.ts:497/518`, `pausedWorkOrderIdsForMachine` (`machinery-repair.ts:303`), `repairResumeWorkOrderIds` |
| Machine -> order -> field | A broken machine pauses the order; the stand stays in the field past its window, so `harvestDelayDays` and storage decay continue | `scheduler/index.ts` carry-over, `crop-completion.ts:556` |
| Cellar -> every root lot | One structure condition multiplies every stored root lot's Night decay | `rootStructureConditionFactor` (`storage-logistics.ts:215`), consumed at `crop-quality.ts:1487-1496` |
| Cellar structure wear | Structure condition falls every 30th day, so all resident lots decay faster together | `structuresWearNight` (`finance/structure-wear-night.ts`) |
| Cooler -> every held bunch lot | One cooler capacity and one condition serve all held flower lots; failure toggles the decay mode for each | `flowerCoolerLoadBunches` (`infrastructure-assets.ts:401`), `advanceStoredCropQuality` (`crop-quality.ts:1296-1333`) |
| Florist demand | Annual headroom is per flower crop and shared by all fields/lots; one settlement reduces it for the year | `floristDemandCapBunches`/`flowerDemandHeadroom` (`flower-enterprise.ts:430-468`) |
| Workers | Hand-cut harvest requires a 4-person crew (`cut_flowers`), and cut labour consumes the worker's daily shift cap | `capacity.ts:183-189`, `postFlowerCutLabour` (`labor.ts:296-329`) |
| Owner | Owner hours cap (10 h sustainable / 12 h cap) and fatigue >= 90 gate | `scheduler/capacity.ts`, `operatorQualifiedForOperation` (`scheduler/index.ts:275`) |
| Contractor | Custom harvest bookings draw on a finite per-service crew-day pool | `contractorPoolCrewDays`, `bookContractor` (`contractor-capacity.ts`) |
| Shared machine slots | One specialist unit = one order at a time; `duplicateEquipmentAcquisition` forbids a second unit of the same `equipmentId` | `machinery.ts:593-600` |

## Worst-case chain (bounded)

1. Beet lifter breaks mid-window (Night breakdown, `machinery-system.ts:426`).
2. Order pauses; the tractor is idle but the only lifter is `outOfService`
   until `readyTick`, and repair parts add 2-5 days
   (`repairPartsDelayDays`, `machinery.ts:997`).
3. The Sep 20-Nov 15 window closes; further harvest is refused
   (`registry-work-order-harvest.ts:318-365`).
4. Beets stay in the ground past the window: frost gate, then the clamp
   storage path (`store_root_crop`) with warm/wet/frozen condition multipliers.
5. Buyer grade falls; the sugar-beet value factor and spot quote fall; cull or
   feed diversion are the only exits.
6. Terminal state is bounded: a zero-quantity lot is dropped, a bankrupt run is
   gated, and no path mints recovery cash.

The same chain on flowers runs through the cooler: a broken cutter delays the
cut past the cut window (the order is then unsettleable), or a broken cooler
queues the harvest with `COOLING_REQUIRED` and decays held lots to cull.

## Gate verdict

**Passes.** The propagation paths are real state-to-state links, not labels:
structure condition to lot decay, cooler condition to flower decay, worker
hours to cut settlement, contractor pool to booked work. The chain terminates
in bounded lot/machine/buyer states.
