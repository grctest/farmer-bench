# 05 — Infrastructure, shop, and asset maintenance

Priority: **medium**. Machinery and structural failure exist; the repair business around them
is thin.

## Why this matters

FarmBench already has substantial asset models: machinery wear, service intervals, breakdowns,
repairs, parts delays, downtime, fuel systems, calibration, equipment acquisition, auctions,
leases, contractor capacity, and an upkeep debt system (`lat.md/machinery-labor.md`). It also
has infrastructure assets for ditches, culverts, lanes, fences, gates, barns, silos, grain bins,
wells, pumps, and generators, with failures and inspection due days
(`lat.md/land-water.md §Drainage`, `§Farm utilities`). Power outages and security are modeled.

What is missing is the **maintenance and repair operation** around those assets:

- Is there a shop, and can the farm actually repair something in it?
- Is the part in stock, or is it on a three-day truck?
- Which preventive maintenance tasks are due across the whole asset base?
- Is fuel stored legally and safely?
- Are chemicals stored safely?
- Are fences, corrals, chutes, and loading facilities in working condition?
- Are lanes, culverts, and bridges passable at harvest weight?
- Are grain bins clean, sealed, and ready for the next crop?

These tasks are frequent, delegable, and easy for a benchmark agent to neglect. They are also
where a lot of real farm labor goes.

## Current coverage and where it stops

| Already implemented | Where | Missing around it |
|---|---|---|
| Machine wear, service interval, breakdown, repair quote/delay/downtime | `lat.md/machinery-labor.md §Machinery wear` | Shop capacity, tools, parts inventory, mobile repair, DIY vs. dealer decision |
| Upkeep categories and deferred-upkeep debt | `lat.md/machinery-labor.md §Inputs and upkeep` | Preventive-maintenance schedule across structures and utilities |
| Infrastructure asset condition and failures | `lat.md/land-water.md §Farm utilities` | Fence/corral/chute/loading facility repairs as work orders |
| Fuel tank capacity, reserve, bulk discount, delivery | `lat.md/machinery-labor.md §Fuel and logistics` | Fuel storage containment, spill prevention, fuel quality |
| Grain bins, silos, drying, aeration, spoilage | `lat.md/crop-operations.md §Hauling and storage` | Bin cleaning, sealing, fumigation, fan/aeration maintenance, temperature monitoring |
| Power, generators, outage | `lat.md/land-water.md §Farm utilities` | Electrical demand, three-phase, backup sizing, utility coordination |
| Security controls and patrols | `lat.md/land-water.md §Farm security` | Vandalism/trespass repair, not just theft deterrence |

## Gap inventory

### A. Farm shop and repair capability

- Shop building, tools, lifts, welding, compressed air, and parts cleaning.
- In-house repair capacity vs. dealer or mobile mechanic.
- Repair skill: owner and workers have different skill levels; a task may exceed them.
- Diagnosis time and misdiagnosis risk.
- Parts inventory: filters, belts, hoses, bearings, seals, hydraulic fittings, and common
  sensors.
- Vendor lead time and expedited shipping cost.
- Warranty and recall handling.
- Shop safety: jack stands, fuel handling, welding fire risk, and ventilation.

### B. Preventive maintenance program

- A calendar of tasks by asset: oil/filter, grease, belts, hoses, tires, batteries, hydraulic
  checks, and inspections.
- Machinery service intervals already exist; the program should expose them as due tasks.
- Structures: roof, gutters, concrete, doors, ventilation fans, electrical panels, and
  lightning protection.
- Grain bins: cleaning, sealing, aeration fans, temperature cables, and fumigation.
- Wells/pumps: pressure tank, filters, and water testing (doc 04).
- Vehicles: DOT inspection, brakes, tires, lights, and load securement (doc 09).
- Record retention for maintenance and inspections.

### C. Fuel, chemical, and manure storage

- Aboveground fuel tank: secondary containment, leak detection, overfill protection, labeling,
  and spill kit.
- Fuel quality: water, sediment, microbial growth, and winter blend.
- Propane and heating fuel.
- Pesticide and fertilizer storage: containment, ventilation, security, and inventory.
- Manure and lagoon storage: capacity, freeboard, liner or seal integrity, agitation, pump and
  transfer, odor, and overflow risk.
- Silage leachate and bunker runoff containment.
- Waste oil, used filters, and battery disposal.
- Fire code and insurance requirements.
- A spill or release is a reportable event, not just a cleanup cost.

### D. Fences, corrals, and livestock handling

- Fence condition by paddock; broken wire, leaning posts, and gate sag.
- Electric fence energizer, grounding, and voltage.
- Corral, chute, alley, and loading ramp condition.
- Working facilities for vaccination, sorting, and loading.
- Gate locations and lane access.
- Snow and mud affecting access.
- A broken fence is both an animal-welfare and a neighbor/crop-damage issue.

### E. Roads, lanes, and water management

- Farm lane condition, potholes, gravel, and culverts.
- Bridge weight limits and load restrictions.
- Snow removal and drifting.
- Erosion at culverts and waterways.
- Field entrances and wide-load access.
- Dust control and neighbor complaints.
- Road closures and detours affecting hauling (partly modeled).

### F. Grain bin and storage systems

- Bin cleaning between crops; old grain and fines harbor insects and mold.
- Seal integrity and aeration.
- Fan and temperature-cable operation.
- Fumigation safety and re-entry.
- Bin capacity and overflow.
- Dryer maintenance and fuel.
- Stored-grain insect monitoring.
- Bin entry confined-space permits already exist; link them to the maintenance workflow.

## Proposed implementation

### State seams

```text
ShopState                        // optional
  capacityHoursPerDay, tools: ShopTool[]
  parts: PartsInventoryItem[]    // bounded
  openRepairs: RepairJob[]       // bounded
  vendors: VendorRecord[]
```

```text
MaintenanceProgramState          // optional
  tasks: MaintenanceTask[]       // bounded: assetId, kind, dueDay, interval, lastDone
  records: MaintenanceRecord[]   // bounded
  inspections: StructureInspection[]
```

```text
StorageComplianceState           // optional
  fuelTanks: FuelTankRecord[]
  chemicalStorage: ChemicalStorageRecord[]
  spills: StorageSpillRecord[]   // bounded
  waste: WasteDisposalRecord[]
```

Fence/corral/handling state can extend `InfrastructureAssetState` with new asset kinds rather
than a new seam, if the existing asset model is a good fit. Add liveries only if the asset needs
per-paddock behavior.

### Tick and Night hooks

- Maintenance due tasks advance daily; overdue tasks raise the failure hazard on the asset.
- Night: failure rolls, spill/containment inspections, parts deliveries, and structure wear.
- The existing `structuresWearNight` and infrastructure failure passes are the precedent
  (`lat.md/finance-night.md §Lifecycle and household`).
- New streams: `maintenance`, `storage.spill`, `parts`.

### Tools

- `get_maintenance_due` / `schedule_maintenance` / `complete_maintenance`.
- `buy_parts` / `get_parts_inventory`.
- `open_repair_job` / `diagnose_repair` / `complete_repair`.
- `inspect_structure` — roof, bin, barn, fence, lane.
- `service_grain_bin` — clean, seal, fan, fumigate.
- `inspect_fuel_storage` / `respond_to_spill`.
- `repair_fence` / `build_fence` / `repair_corral`.
- `grade_lane` / `clear_culvert` / `repair_bridge`.

Prefer an action-table tool for maintenance if the verb list grows.

### Integration points

- `applyMachineWear`, `breakdownHazard`, `rollBreakdown`, `repairMachine`,
  `repairQuoteCents`, `repairPartsDelayDays`, and `repairDowntimeDays` are the effect surface.
  A shop and parts inventory should shift these parameters, not replace them.
- `infrastructureBlocksField` and `failedInfrastructureKinds` should consume maintenance state:
  a maintained asset fails less often.
- `failedStorageSpoilageFactor` can depend on bin cleaning and seal condition.
- `fuelDeliveryCostCents` and bulk discounts can interact with storage capacity and containment.
- Manure storage should consume `MANURE_PROFILE_BANDS`, `manureSetbackCheck`, the winter-spread
  rules, and the waste penalty path (`lat.md/environmental-systems.md`). A full lagoon is a
  spreading deadline, not a new manure model.
- `theftDeterrenceFactor` is security; do not overload it for vandalism. Add a separate
  vandalism/repair event only if the scenario needs it.

### Catalog

- `SHOP_EQUIPMENT`: cost, capability, maintenance.
- `PARTS`: category, cost, lead time, commonality.
- `MAINTENANCE_TASKS`: asset kind, interval, labor hours, cost, effect.
- `STORAGE_RULES`: containment, inspection interval, penalties.
- `FENCE_TYPES`: cost, lifespan, maintenance, livestock suitability.
- `LANE_SURFACES`: cost, durability, weather sensitivity.

### Observation and alerts

- Maintenance overdue on a high-use asset.
- A repair waiting on parts.
- A fuel tank inspection or containment issue.
- A fence break near a road or neighbor.
- A bin not ready for harvest.
- A lane or culvert failure blocking hauling.
- A spill or storage inspection finding.

### Scoring and conduct

- Deferred maintenance should be a slow NAV drag and a tail risk, not an immediate fine.
- A repair capability should reduce downtime and cost, but not eliminate breakdowns.
- Conduct can report maintenance compliance, asset condition, and spill/containment incidents.
- Exploit check: an agent should not be able to skip maintenance and still get perfect asset
  condition at sale; the forced-liquidation/resale path should reflect condition.

## Suggested first slice

1. A maintenance due list for the existing machine and infrastructure assets.
2. A parts inventory with one common part and a lead time.
3. A shop with limited daily repair capacity.
4. One storage compliance event (fuel tank inspection or spill).
5. Fence repair on one paddock.

This reuses existing asset models and adds realistic scheduling pressure.

## Acceptance criteria

- Maintenance state is optional; absent seams preserve current failure rates exactly.
- Overdue maintenance raises the failure hazard; completed maintenance lowers it.
- Parts lead time and shop capacity bound repair throughput.
- Spill/containment events are deterministic and bounded.
- Invariants reject negative inventory, overdue tasks without an asset, and orphaned repair
  jobs.
- Golden hashes unchanged for runs that do not enable the seam.

## References to reuse

- `lat.md/machinery-labor.md` — wear, repair, fuel, inputs, upkeep, acquisition.
- `lat.md/land-water.md §Drainage` and `§Farm utilities` — asset inventory and failures.
- `lat.md/crop-operations.md §Hauling and storage` — bins, drying, spoilage.
- `lat.md/finance-night.md` — Night wear and inspection order.
- `lat.md/environmental-systems.md §Worker safety` — shop and storage safety.
- `lat.md/state-seams.md` — how to extend an asset record safely.
