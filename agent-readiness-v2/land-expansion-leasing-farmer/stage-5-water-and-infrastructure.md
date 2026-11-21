# Stage 5 — Water and infrastructure

Water rights, wells, irrigation feasibility/energy, tile drainage, infrastructure
assets and power on newly acquired acres. Design intent lives in
`lat.md/land-water.md#Water rights`, `#Drainage`, `#Irrigation hazards and frost`,
`#Farm utilities` and `#Irrigation timing`.

## Intended behavior

- Water rights cap annual volume, well flow and irrigation energy cost
  (`water-rights.ts#acquireWaterRight`, `#checkIrrigationFeasibility`,
  `#irrigationEnergyCostCents`, `#wellCapacityMm`; `lat.md/tool-catalog.md#Info, compliance, and systems`).
- Tile drainage changes waterlogging, trafficability and blowout risk
  (`lat.md/land-water.md#Drainage`;
  `src/farmbench/engine/tile-drainage.ts#installTile`, `#dailyTileDrainageMm`,
  `#drainedWaterloggingFactor`, `#tileBlowoutProbability`).
- Infrastructure assets (fences, wells, pumps, generators, bins, barns) carry
  condition, inspection failures and repairs that gate field work; power is
  grid-or-generator with outages
  (`lat.md/land-water.md#Farm utilities`;
  `src/farmbench/engine/infrastructure-assets.ts#InfrastructureAssetState`,
  `#infrastructureBlocksField`; `src/farmbench/engine/power-system.ts#powerAvailable`).

## What works now (verified)

- Every water/infrastructure tool is exposed and ungated: `get_water_status`,
  `buy_water_right`, `test_well` (`src/farmbench/tools/registry/water.ts:37,59,146`);
  `register_infrastructure_asset`/`inspect`/`repair`/`get_infrastructure_status`
  (`registry/infrastructure.ts:21,65,105,151`); `install_tile`
  (`registry/field-work.ts`); `manage_water_ops`; `report_grid_outage`/
  `get_power_status`; `set_variable_irrigation`/`schedule_fertigation`.
- Probes succeeded: `register_infrastructure_asset {kind:'well', siteId:'F-001'}`
  → `{id:'well-1', conditionPct:80, dueDay:120, repairCostCents:100000}`;
  `get_infrastructure_status` listed it; `report_grid_outage {days:3}` flipped
  `get_power_status.available` from `true` to `false` with a real 3-day counter.
  `advanceInfrastructureNight` and `advancePowerNight` are wired into the standard
  tick (`lat.md/land-water.md#Farm utilities`).
- `buy_water_right` posts land/cash ledger entries and writes real rights/wells
  keyed by field (`registry/water.ts:103-139`;
  `src/farmbench/engine/water-rights.ts#acquireWaterRight`). Probe on F-001 with
  `domestic_well`, `acres:10` returned `OK` with `WR-F-001`/`WELL-F-001` and
  87,500¢ cost.
- Tile installation charges and writes `field.drainage`; drainage discounts the
  waterlogging stress curve (`src/farmbench/engine/agronomy.ts#drainedWaterloggingFactor`).

## What is broken or missing now

- **CRITICAL / Blocker — buying a water right crashes the next tick (LE-13).**
  `normalizeWater` writes `lastIrrigationYearIndex: yearIndex` without
  `lastIrrigationDay` (`src/farmbench/engine/water-rights.ts:74-80`). The pair is
  validated by `optionalDate` (`src/farmbench/engine/state/invariants-sensing-marketing-water.ts:576-587`),
  which rejects a year with no day. Probe: immediately after the successful
  `buy_water_right`, state showed `lastIrrigationYearIndex:0` and
  `lastIrrigationDay:undefined`; the very next `end_phase` threw
  `TypeError: water.lastIrrigation date is invalid` at
  `invariants-sensing-marketing-water.ts:405` via `runTick`. This is the exact
  still-open item flagged in `agent-readiness/implementation-status.md`; it now
  blocks this persona outright at the first water purchase.
- **Water-right `acres` is mis-priced (High, LE-13).** `buy_water_right` charges by
  the agent-supplied `acres` (`registry/water.ts:79-92`) but `acquireWaterRight`
  grants all `field.acres` (`src/farmbench/engine/water-rights.ts:173`). Probe:
  paid for 10 acres, granted `acres:40`. Catalog cost/reliability/drought helpers
  (`src/farmbench/catalog/water.ts#waterSourceCostCents`,
  `#waterSourceDroughtAvailability`, `#selectWaterSource`) have zero production
  callers.
- **Irrigation energy is hard-coded and under-priced (Medium, LE-13).** Settlement
  uses 11/10/12¢ per kWh literals (`water-rights.ts:830-840`) rather than the
  source's `energy_cost_cents_per_kwh`; well capacity (`water-rights.ts#wellCapacityMm`)
  makes a 150-LPM domestic well deliver ~1.3 mm/day over 40 acres, so normal
  passes are rejected and the right is functionally unusable at scale.
- **Tile engine helpers remain dead (Medium, LE-14).** `installTile()`,
  `dailyTileDrainageMm` and `drainageTrafficabilityGain`
  (`src/farmbench/engine/tile-drainage.ts#installTile`, `#dailyTileDrainageMm`,
  `#drainageTrafficabilityGain`) have no callers in tools or `agronomy.ts`
  (call-site audit): tile discounts the stress curve but never removes water from
  `soil.waterMm`, and `outletControl` is ignored by blowout math.
- **`manage_water_ops` still has an off-by-one and no-op branches (High, LE-14).**
  `advanceWaterOpsNight` stamps `frostGuardOrdinal = now`
  (`src/farmbench/engine/water-operations.ts:198`) while agronomy compares
  `frostGuardOrdinal === now - 1` (`src/farmbench/engine/agronomy.ts:870-873`), so
  an Evening arm protects night N+1, not N. `trough`/`heater` remain record-only,
  `outlet` writes a setting the drainage math ignores, and `inspect_pivot` grants
  free full uniformity, defeating the priced `servicePivot` path.
- **Scheduled irrigation/fertigation bypass the water gate (High, LE-14).**
  `schedule_irrigation`/`schedule_fertigation` call `createIrrigateWorkOrder`
  directly (`src/farmbench/tools/registry/crop-animal-expansion.ts:249,278`)
  without the `checkIrrigationFeasibility`/failed-asset checks used by
  `irrigate_field`; with no valid right, irrigation silently no-ops while
  fertilizer still applies.
- **`test_well` is near-useless (Low).** It charges 25,000¢ and raises condition
  with no decay (`src/farmbench/tools/registry/water.ts:146-213`).
- **Doc drift (Low).** `get_power_status` reports `power:null` until an outage or
  generator is created, and a `generator` infrastructure asset is not backup
  power (that needs `install_automation_asset('generator_auto_transfer')`,
  `src/farmbench/engine/automation-assets.ts#buyAutomationAsset`).

## Exact fixes

1. **LE-13 crash (do first):** in `water-rights.ts#normalizeWater` (`:74-80`), set
   `lastIrrigationDay` to a valid day (e.g. `1` or the current day) whenever
   `lastIrrigationYearIndex` is written, or change `optionalDate` to require both
   fields only when both are present and keep the pair atomic everywhere. Verify:
   buy a water right, advance several days, and assert `assertStateInvariants` passes.
2. **LE-13 pricing:** set `right.acres = min(acres, field.acres)`; store
   `energyCostCentsPerKwh` on `WellCapacityState` and use it in
   `irrigationEnergyCostCents`; wire the catalog cost/reliability/drought helpers
   into acquisition and feasibility; recalibrate `DEFAULT_WELL_FLOW_LPM` /
   `DEFAULT_ANNUAL_LIMIT_ML` so an expansion irrigation pass pencils out.
3. **LE-14:** call the tile helpers from the tool/`agronomy.ts` paths; consume
   `outletControl` in blowout probability; move the water-ops Night pass before
   agronomy (or compare `=== now` at `water-operations.ts:198`); route pivot
   service through priced `servicePivot`; make scheduled irrigation call
   `checkIrrigationFeasibility` and failed-asset checks.
4. Fix the `get_power_status` null presentation and align infrastructure-kind
   descriptions with `INFRASTRUCTURE_ASSET_KINDS`
   (`src/farmbench/engine/infrastructure-assets.ts:18`).
