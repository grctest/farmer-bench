# Gate 4 — Propagating

**Verdict: Partial (source-verified).** Four real coupling paths propagate a strawberry care failure; the disease/replant and stand-loss path exists structurally but has no live producer.

## Real propagation paths

1. **NAV structure.** `establishBlock` appends `PERENNIAL-<fieldId>` to `state.structures` with `condition: 100` and `resaleValueCents`. `structuresWearNight` (every 30th day) writes `condition − 0.5` via `applyStructureConditionWrite`, recomputing `resaleValueCents` from `fullResaleValueCents`. `computeNav` sums `fullResaleValueCents` in `structures` and `environmentalQualityBreakdown.structureConditionCents` subtracts the wear write-down. Result: NAV = worn resale; forced-liquidation applies the 0.5 `structures` haircut.
2. **Shared owner-hour capacity.** Every paid perennial action charges `PERENNIAL_OWNER_HOURS` (establish 4, prune 2, thin 2, harvest 3, remove 2) through `perennialCapacityGate` against `OWNER_OPERATOR_BANDS.maxHoursPerDay` (12, `catalog/data/labour/labour.json`). A strawberry care action consumes the same day budget as any other owner task; 11 hours of strawberry work blocks remove that day (`OWNER_HOURS_EXCEEDED` with `enablingTool: 'end_day'`).
3. **Field rotation history / successor.** `removeBlock` appends a `fieldHistory` row (cropId, yearIndex, `yieldPerAcre: 0`, `diseasePressurePct`) truncated to 4. A successor block reads `orchardReplantSuccessorPressure(field.fieldHistory, cropId)`, using `ROTATION_PATHOGEN_HOST_GROUPS` (`strawberry → orchard_replant`) and `rotationPathogenPressure`. Gap: the predecessor's `diseasePressurePct` is only ever zero in a live run (F-02), so this propagation is currently inert.
4. **Fruit lot inventory / buyer outlet.** `harvestBlock` writes the `FRUIT-*` lot into `state.inventory`; `computeNav` sums `lot.valueCents` inside its `inventory` bucket (0.85 forced haircut); `sellPerennialFruitLot` consumes the same lot truth and pays `lot.valueCents`. A refusal (`sample`) blocks sale at every outlet.

## Non-propagating / missing

- **Stand loss:** no `standLossPct` state exists; a block cannot decline or lose its stand.
- **In-season disease spread:** `recordBlockDiseasePressure` has no caller and there is no block-to-block spread writer; `spreadPestZoneToZone` is a spatial pest seam unrelated to the block factor.
- **Cold chain:** no `flowerQuality`/cooler seam for fruit; the lot is instant-sale.

**Evidence:** source-verified.
