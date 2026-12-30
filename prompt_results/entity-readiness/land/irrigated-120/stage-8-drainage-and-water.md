# Stage 8 — Drainage and water interaction

## Scope

Verify `installTile`/`DEFAULT_TILE_SYSTEM` (15 m spacing, 1.1 m depth, 12 mm/day, 95,000¢/acre),
`tileDrainageForSoilWater`, `drainedWaterloggingFactor` (WFPS 0.55–0.8),
`drainageTrafficabilityGain` (cap 0.25), `tileBlowoutProbability`, `applyTileBlowout`/
`repairTileBlowout` (8% of install) and `drainageNightEffects` change `irrigated_120`'s persisted
water state, and that a failed outlet or blowout is visible and repairable. Also verify the pivot
and water-right gate that makes irrigation feasible on `irrigated_120`.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `install_tile` (`field-work.ts`), `get_drainage_status` (infrastructure 1035), `repair_tile` (1149), `manage_water_ops` (`water-operations.ts`), `buy_water_right` (water 325), `irrigate_field` (field-work 448), `schedule_irrigation` (crop-animal-expansion 318), `inspect_pivot` (field-work 15.16), `winterise_irrigation` (15.15), `get_winterisation_status` (infrastructure 624), `repair_burst_pipe` (684), `set_field_setbacks` (water 603), `get_water_status` (water 118) | source-verified |
| Tile design | pass | `DEFAULT_TILE_SYSTEM` (96): 15 m / 1.1 m / 12 mm/day / 95,000¢/ac; `TILE_DESIGN_BOUNDS` (110); `validateTileSystem` (121); `tileInstallationCostCents` (210) = acres × 95,000 | source-verified |
| Install gate + posting | pass | `install_tile` rejects already tiled / frozen soil / bad fractions / bad design, posts debit `structures` / credit `cash`, sets `field.drainage`, persists `installCostCentsPerAcre`; tile also valued in NAV via `scoring.ts#fieldTileValueCents` (827) | source-verified |
| Drainage drains soil water | pass | `tileDrainageForSoilWater` (311) called by `agronomy-field-weather.ts` (306) and `drainageNightEffects` (905); uses `effectiveDrainageCoefficientMmPerDay` (condition, blowout, blocked outlet, controlled outlet, failed-asset derate) | source-verified |
| Waterlogging relief | pass | `drainedWaterloggingFactor` (375): onset WFPS 0.55, full 0.8; called by `agronomy.ts` (1858); `drainageTrafficabilityGain` (450) capped at 0.25 and rounded to 4dp; `tileReopensField` (469) | source-verified |
| Night drainage pass | pass | `drainageNightEffects` (905) called from `automation.ts#advanceDrainageNight` (363); `runNightAutomations` (scheduler 2326) runs nightly; persists `trafficabilityGain`, decayed condition, maintenance | source-verified |
| Blowout roll | pass | `agronomy-field-weather.ts` (168–230): Night-only, tile installed and not blown out, `tileBlowoutCooldownActive` (once per crop year), `blowoutProbabilityForField` → `stormTileBlowoutProbability` (626); on success `applyTileBlowout` (687), stamps season key and emits `TILE_BLOWOUT` notice | source-verified |
| Blowout cost/repair | pass | `tileBlowoutRepairCostCents` (674) = acres × installCost × 0.08; `repair_tile` posts debit `structures` / credit `cash`, calls `repairTileBlowout` (737) which clears blowout/outlet, restores condition ≥0.9, deliberately does not re-arm the roll | source-verified |
| Outlet block/unblock | pass | `manage_water_ops` action `block`/`unblock` calls `setOutletBlocked` (252) and writes `drainage.outletBlocked`; `get_drainage_status` publishes `outletBlocked`, `outletControl`, `retentionPct`, `blowoutProbability` | source-verified |
| Water right exists for the pivot | pass | `water-rights.ts#parcelSupportsIrrigation` (185) true for `irrigation_pivot`; `ensureFieldWater` (257) lazily creates `WR-<fieldId>` + `WELL-<fieldId>`; `checkIrrigationFeasibility` (~700) gates depth vs right, well capacity, soil saturation and burst; the order gate resolves catalog features (`field-work-irrigation-gates.ts` 63–70) | source-verified |
| Pivot uniformity | pass | `pivotUniformityFactor` (987): undefined→1, ≥85→1, else 0.55+pct/200 floored 0.5 and `clogged` below 70; `water-operations.ts#servicePivot` raises uniformity and charges 6,000¢ | source-verified |
| Winterisation / burst | pass | `WINTERISATION_DEADLINE_DAY = 280` (1032), `WINTERISATION_COST_CENTS = 6,000` (1036), `BURST_PIPE_REPAIR_COST_CENTS = 65,000` (1045), `BURST_REPAIR_WINDOW_DAYS = 21` (1050); `winterisationStatus` (1062)/`burstPipeOutcome` (1093); Night burst check in `agronomy-field-weather.ts` (235–275); `applyWinteriseCompletion` (1236) stamps year/day; `repair_burst_pipe` clears the stamp and posts the bill once using `burstCostPosted` | source-verified |
| Pivot identity after acquisition | **defect** | `hasIrrigationSystem` (1211) reads only `water` rights/wells or `pivotUniformityPct`; `servicePivot` / `winterise_irrigation` / `get_winterisation_status` / Night burst check therefore see no irrigation system on a freshly acquired `irrigated_120` field until a right exists, even though the catalog says `irrigation_pivot`; `field.parcelFeatures` is never copied — **IR-01** | source-verified |
| Acquired field drainage initial state | note | `field.drainage` is undefined until `install_tile`; `get_drainage_status` returns a real row with `tileInstalled:false` and enabling `install_tile`; no tile/Nav cost until installed | source-verified |

## Trace

- **Public tools**: `install_tile`, `get_drainage_status`, `repair_tile`, `manage_water_ops`,
  `buy_water_right`, `irrigate_field`, `schedule_irrigation`, `winterise_irrigation`,
  `get_winterisation_status`, `repair_burst_pipe`, `inspect_pivot`, `set_field_setbacks`.
- **Handler → engine**: `installTile` → `field.drainage`; `assertIrrigationOrderGates` →
  `checkIrrigationFeasibility` + `fieldWaterSetbackCheck`; `advanceWaterOpsNight` → frost arm;
  `servicePivot` → `pivotUniformityPct`.
- **Engine mutation**: `field.drainage.*`, `field.pivotUniformityPct`, `field.winterisedYearIndex/Day`,
  `field.burstUntilDay` / `burstCostPosted`, `state.water.rights/wells/irrigationEvents`, ledger.
- **Scheduler / Night**: `agronomy.ts` per-field settlement (drainage, burst), `automation.ts`
  `advanceDrainageNight` (runNightAutomations), `water-operations.ts#advanceWaterOpsNight`
  (agronomy 1294 / labor-system 578).
- **Persisted state**: `FieldDrainage` (tile, condition, blowout, outlet, gain), water rights/wells,
  burst/winterise stamps; invariants `assertDrainageState` bounds tile design and gain 0..0.25
  (`invariants-extra.ts` 2550–2603).
- **Observation**: `get_field_status` publishes `drainage`, `tileInstalled`, `tileBlowout`,
  `effectiveDrainageMmPerDay`, `trafficabilityReason`; `get_drainage_status` publishes blowout odds;
  `get_winterisation_status` lists irrigated fields and enabling tools; `TILE_BLOWOUT`,
  `PIPE_BURST_ACTIVE` and `NO_WATER_RIGHT` notices/ alerts.
- **Ledger / NAV**: tile install/repair to `structures` (tile also valued in `fieldTileValueCents`);
  irrigation energy to `utilities`/`cash`; winterise 6,000¢ and burst 65,000¢ to `repairs`/`cash`.
- **Exact symbols**: `engine/tile-drainage.ts#installTile`, `#DEFAULT_TILE_SYSTEM`,
  `#tileDrainageForSoilWater`, `#drainedWaterloggingFactor`, `#drainageTrafficabilityGain`,
  `#tileBlowoutProbability`, `#stormTileBlowoutProbability`, `#applyTileBlowout`,
  `#repairTileBlowout`, `#drainageNightEffects`, `#setOutletBlocked`;
  `engine/water-rights.ts#parcelSupportsIrrigation`, `#ensureFieldWater`,
  `#checkIrrigationFeasibility`, `#pivotUniformityFactor`, `#winterisationStatus`,
  `#burstPipeOutcome`, `#hasIrrigationSystem`, `#fieldSetbackDistancesFromFeatures`.

## Status

**Functional in source; pivot identity partially effective.** Tile drainage changes persisted water
state, trafficability and blowout risk, and every failure is visible and repairable. The water-right
gate works once the field has a right, but a freshly acquired `irrigated_120` cannot be serviced or
winterised as a pivot until a right is created, because `parcelFeatures` was dropped (IR-01).
Runtime not re-probed.
