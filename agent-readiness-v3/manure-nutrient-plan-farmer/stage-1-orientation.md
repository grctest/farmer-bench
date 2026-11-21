# Stage 1 - Orientation

## Intended behavior

The agent should see its manure obligations before anything goes wrong: animal units versus the 500 AU MMP threshold, plan standing, storage fill, and fee dues. The design places this in `manureManagementStatus` ([environmental-systems#Manure management](../../lat.md/environmental-systems.md)) and in `buildObservation` alerts ([tools#Observations](../../lat.md/tools.md)); `get_mmp_status` and `manage_manure status` are the enabling read tools.

## What works now

Both read tools are exposed, reachable in all phases, and return real state. Seed-1 probe (defaults, no setup):

- `get_mmp_status` returns `animalUnitCapacity: 400`, `herdAnimalUnits: 0.3`, `effectiveAnimalUnits: 400`, `thresholdAu: 500`, `mmpRequired: false`, `classification: 'safo_exempt'`, `initialFilingStatus: 'not_required'`, and fee quotes of 0. It also lists the two scenario-installed facilities and the calibrated framework constants (`pIndexUpdateYears`, `soilTestYears`, `soilSampleAcres`, `recordRetentionYears`, `syntheticNThresholdEnforcement`). Source: `src/farmbench/engine/manure-management.ts:69-166`, tool at `src/farmbench/tools/registry/compliance.ts:663-684`.
- `manage_manure action=status` returns `dailyGenerationKg`, per-facility `levelKg/capacityKg/daysToFull`, windrow readiness, haul count, and alert ids. Source: `src/farmbench/tools/registry/manure-storage.ts:63-90`.
- `get_manure_applications` lists the compliance application ledger.

## What is broken / missing now

**The agent is oriented into a dead end.** The opening is below the MMP threshold, so there is no plan to hold, no fee due, and no ban/filing obligation the persona can act on. `animalUnitCapacity` comes from `STARTING_FACILITIES_BY_CONFIG.standard` (`facility_swine_finisher_small`: 1,000 head x 0.4 AU = 400 AU) at `manure-management.ts:56-66`; `effectiveAnimalUnits = max(animalUnitCapacity, herdAnimalUnits)` at `:101` and `mmpRequired = effectiveAnimalUnits > 500` at `:102`. Nothing in the public tool surface writes `extendedSystems.compliance.manureFacilities`, so capacity is pinned at 400 AU. Closing the gap with herd AU alone is not feasible (F1). `file_report report_type=mmp` was probed and returns `PREREQUISITE: "MMP filing is not applicable below the provisional AU threshold"` (`src/farmbench/tools/registry/compliance.ts:59-70`).

**Observation does not surface MMP obligations proactively.** `buildObservation` includes `manureAlerts(state)` at `src/farmbench/engine/observe.ts:929`, but `manureAlerts` (`manure-storage.ts:565-603`) only emits `manure:full:*` and `manure:cured:*` events. There is no MMP threshold/fee-due/ban-window alert and no `get_mmp_status` enabling hint in the base observation; `profit-opportunities.ts` contains no manure tool. The agent must already know to call `get_mmp_status`. (F9)

## Exact fixes

1. F1: make the default/opening scenario a CFO at or above the threshold - raise `facility_swine_finisher_small` design capacity to >=1,250 head (1,250 x 0.4 = 500+ AU) in the animal facility catalog, or lower `MMP_ANIMAL_UNIT_THRESHOLD`/add a scenario opening with a >500 AU herd. This makes orientation return `mmpRequired: true` and a real fee quote.
2. F9: add an MMP obligation alert in `manureAlerts` when `mmpRequired` and fees are due, naming `get_mmp_status` and `file_report`; add a `manage_manure`/`apply_manure` entry to `visibleProfitOpportunities` so the chain is discoverable from `buildObservation`.
3. Keep both status tools phase `*` (already correct) so obligations are readable in every interactive phase.
