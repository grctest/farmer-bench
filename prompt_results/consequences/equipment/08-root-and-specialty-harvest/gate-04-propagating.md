# Gate 4 - Propagating

Real paths reach tractor, cellar/cooler, lots, fields, florist demand, workers,
contractors and shared capacity.

## Verified couplings (source-verified)

- **Tractor/implement:** harvest wear follows the working implement as well as
  the power unit through `createMachinerySystem`; the header/implement fleet
  record must be delivered, serviceable and current (`machineCapabilityVerdict`,
  `machinery-labor.md#Equipment cross-cutting behavior`).
- **Cellar:** `rootStructureConditionFactor` scales decay by structure condition;
  `rootOccupancyCwt` bounds intake to structure capacity; storm-damaged
  structures therefore speed root loss.
- **Lots:** a bruised/blighted lot's `storageLossPct` and grade persist and feed
  every later sale through `effectiveGradeForLot`/`settledLotPriceCents`.
- **Florist demand:** `settleFloristDemand` caps sold bunches by seeded annual
  demand (`floristDemandCapBunches`, 120-480) and records settlements; a cull
  lot is refused with `QUALITY_REFUSED` and `enablingTool: sell_direct`
  (`flower-enterprise.ts:454-560`).
- **Workers/contractors:** flower cuts book per-cut labour through
  `postFlowerCutLabour`; custom hire is available through the shared contractor
  pool and `customHireWindowAvailable`.
- **Shared capacity:** specialist work orders consume the same crew/machine
  slots as any other order (`phaseCapacity`).

## Weak or missing propagation

- **Cooler:** a harvested flower lot is not linked to the cooler
  (`storageStructureId` absent), so a cooler failure cannot propagate to it;
  capacity is not consumed either (F3).
- **Frost:** a root lot stored with the free default `protected` is exempt from
  frost loss entirely, so cold cannot propagate to it (F1).
- **Potato outlet refusal:** the processor refusal matrix does not propagate to
  settlement; it is returned as advisory data only (F4).

## Verdict

Propagation is real for grade, rot, labour, demand and shared machinery; it is
blocked for cooler failure, frost under default clamp, and outlet refusal.
