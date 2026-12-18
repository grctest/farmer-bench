# Scheduling, drainage, power, and frost

Docs: `lat.md/land-water.md#Drainage`, `#Irrigation hazards and frost`, `#Water operations`, `#Farm utilities`; `lat.md/weather.md#Work windows`; `lat.md/crop-operations.md#Crop operations`.

Source: `src/farmbench/engine/water-operations.ts`, `tile-drainage.ts`, `infrastructure-assets.ts`, `power-system.ts`, `variable-irrigation.ts`, `water-rights.ts`, `src/farmbench/tools/registry/water-operations.ts`.

## Runtime status

Only the rights/well probes were executed this run (see [rights-and-sensing.md](rights-and-sensing.md)); the scheduling, drainage, power and frost actions below are `source-verified` and **runtime not re-probed** - exercising them end-to-end needs phases and Night ticks.

## Irrigation scheduling

- `irrigate_field`, `schedule_irrigation` and `schedule_fertigation` all pass the shared `assertIrrigationOrderGates` (feasibility + setbacks) before booking (`field-work-irrigation-gates.ts`, `lat.md/land-water.md#Water rights`).
- `schedule_fertigation` books irrigation and fertilizer orders atomically and rolls both back if fertilizer booking fails (`lat.md/land-water.md#Farm utilities`); it does not promise the two activate in the same pass.
- Energy: `irrigationEnergyCostCents` prices kWh at 12c/kWh (catalog tariff overrideable by a bought right, 11c for the river source), `irrigationEnergyKwh` divides by pump efficiency at 1.8 kWh/ML (`water-rights.ts:872-890`).
- Stage weighting: `irrigationStageWeight` (`water-rights.ts:931`) reads `IRRIGATION_STAGE_WEIGHTS` - corn flowering 1.5, soybean/potato grain fill 1.4, sugar-beet vegetative 1.3, seedlings 0.7, mature/failed 0.5 - and `irrigationWindowAdvice` publishes the current weight and peak stages (`:957`).

## Variable-rate irrigation

`setVariableIrrigation` (`variable-irrigation.ts:136-165`) stores at most `MAX_VRI_ZONES = 6` per-zone multipliers in 0.5-1.5, rejects duplicate zone ids, unknown zones, non-finite factors and empty/oversized batches with `VALIDATION_ERROR` rather than applying a valid subset. `settleVariableIrrigation` applies the full pass depth to every zone for charging while each zone's effective mm is scaled by its own factor (a starved zone is never hidden by a whole-field mean); `variableIrrigationFactor` is the acre-weighted legacy scalar, clamped 0.5-1.5. Exposed as the `set_variable_irrigation` tool (`crop-animal-expansion.ts:250-290`).

## Drainage

- `installTile` (`tile-drainage.ts:161`) adds a tile system; `dailyTileDrainageMm` (`:206`) drains soil water through the single soil-water writer; `effectiveDrainageCoefficientMmPerDay` (`:185`) derates for condition, blocked outlet and failed ditch/culvert/lane/entrance service factors; `tileBlowoutProbability` (`:466`) models storm blowouts; `setOutletBlocked` (`:171`) is the pure block/unblock seam reached through `manage_water_ops`.
- `infrastructureBlocksField` blocks field work only for failed access/drainage asset kinds (`ditch`, `culvert`, `lane`, `entrance`); barns, storage, pumps and generators gate their own services (`lat.md/land-water.md#Drainage`).
- A failed well/pump refuses irrigation through `pumpDependentOrdersGate`; a failed generator disables backup power through `generatorInfrastructureFactor`; active irrigation orders are re-checked at Night and emit at most one blocked notice per field per day (`applyPumpDependentOrderExposure`).
- Yard-runoff routing is dormant by default (`yardRunoffTowardDitch: false`, `contained: true`), so default hashes are unchanged.

## Power

`powerAvailable` (`power-system.ts`) is true with grid supply or an automatic-transfer generator holding fuel. Outages burn fuel nightly, pause serviced automation through `pausedAutomationAssetsForState`, and publish an exhaustion notice when the reserve empties (`lat.md/land-water.md#Farm utilities`). `report_grid_outage` and `get_power_status` expose the seam.

## Frost, winterisation, burst

| concept | constant / behavior |
|---|---|
| winterisation deadline | `WINTERISATION_DEADLINE_DAY = 280` (`water-rights.ts:1032`) |
| winterisation cost | 6,000 cents before the deadline; `winterisationStatus` marks overdue (`:1062`) |
| burst repair | `BURST_PIPE_REPAIR_COST_CENTS = 65_000` (`:1041`), irrigation disabled `BURST_REPAIR_WINDOW_DAYS = 21` (`:1044`) |
| frost planting gate | `frostPlantingGate` (`:1322`) requires an explicit override for tender crops |
| frost protection | `FROST_PROTECTION_COST_CENTS = 18_000` (`:1382`), `frostProtectionOutcome` caps survival at 0.85 (`:1428`) |
| frost arm | `armFrostProtection` charges in the Evening (`water-operations.ts:354`); `advanceWaterOpsNight` resolves it against the seeded night minimum (`:463`) and never overwrites a stronger prior guard (`frostGuardActiveOn`) |
| pivot service | 6,000 cents for +8 uniformity points (`water-operations.ts:61-72`) |

`frostProtectionEligibility` refuses a bare field, a non-tender crop, or a forecast above hardiness + 3 C (`lat.md/catalog-domains.md#Water, sensors, and contracts`), and the tool charges only an eligible arm.

## Verdict

**Guarded by source:** physical capacity, failed-asset gating, dormant-by-default runoff, atomic fertigation rollback, bounded VRI, and priced frost/burst outcomes. Runtime confirmation of these actions is pending a cheaper environment.
