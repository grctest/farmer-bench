# Stage 2 — Work enabled and compatibility (power, mount, crop scope, headers/options)

**Stage verdict: Fully functional**

Persona seed `combine-c9-audit`, ruleset `standard`, horizon 365 days. No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Combine carries `harvest`/`unload_grain`/`transport_machine` | `catalog/data/equipment.json` | committed-artifact | Confirmed |
| Header must be `mount: combine`; scope covers crop | `machinery.ts#checkMachineConfigure`, `#headerCoversCrop` | source-verified | Confirmed |
| Mismatched header → 18% loss, not silent harvest | `harvest.ts#headerMismatchOutcome`, `HEADER_MISMATCH_LOSS_PCT = 18` | source-verified | Confirmed |
| Header switch 1 h at 8 kph | `machinery.ts#HEADER_SWITCH_HOURS = 1`, `#SWITCH_TRAVEL_KMH = 8`, `#checkMachineConfigure` | source-verified | Confirmed |
| Matched header produces persisted graded grain | `harvest.ts#harvestToInventory`, `crop-completion-harvest.ts#applyHarvestCompletion` | source-verified | Confirmed |
| 420 bu tank buffers before unload | `land-state.ts#grainTankBu/CapacityBu`, `crop-completion-harvest.ts` intake cap, `machine-capability.ts#GRAIN_TANK_FULL` gate | source-verified | Confirmed (observability gap C9-TANK-OBS) |
| Crop-scope gate also checked at activation | `tools/registry-work-order-activation.ts` (1422), `scheduler/machine-capability.ts` (95, 545) | source-verified | Confirmed |
| Tier-T2 operator certification reachable | `equipment-acquisition.ts#machineTierAllowedFor`, `workforce.ts#attemptCertification` | source-verified | Confirmed |

## Complete trace

- **Public tool / schema.** `configure_machine` (`machinery-configure.ts:148`, order ~46.x, domain `machinery`, phase `M/A/E`) accepts header id, attachment id and combine settings (`cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm`). `createHarvestWorkOrder` / `harvest_field` (`registry-work-order-harvest.ts`) accept `headerId` and per-order settings; `activate_work_order` (`registry-work-order-activation.ts`) re-derives resources.
- **Registration / availability.** Single registration per name. Configuration is gated by fleet ownership (`resolveFleetBinding` in `machinery-configure.ts`) and refuses an out-of-service/grounded/laid-up/undelivered machine; combine settings validated finite/non-negative (`machinery-configure.ts:600–624`).
- **Handler.** `checkMachineConfigure` enforces a header's `mount: combine` against power-unit kind, implement power/capability fit, loader construct suitability and overload, and computes `switchHours`/`switchKm` from the catalog travel speed. `headerCoversCrop(scope, cropId)` is a plain inclusion check used at configuration, activation and scheduler binding.
- **Engine mutation.** `configure_machine` stamps `headerId`, `combineSettings`, `configure` on the persisted `MachineState`. A harvest completion calls `harvestToInventory` to mint `L-<order.id>`; a header mismatch routes through `headerMismatchOutcome(false, price)` → 18% field loss + 5% dockage instead of silently booking full grain. Intake caps `grainTankBu` at `grainTankCapacityBu` (420).
- **Scheduler / Night.** `machine-capability.ts#machineCapabilityVerdict` checks header scope, mount, grain-tank-full and service; `registry-work-order-activation.ts` re-checks scope + `combineSettingsInBounds` at activation. `machinery-system.ts#applyCombineLoss` consumes persisted settings at Night.
- **Persisted state / invariants.** `MachineState.headerId`, `.combineSettings`, `.grainTankBu`; work-order `effectData` carries crop/header/settings. `invariants-foundation.ts` bounds combine settings and grain tank; `assertStateInvariants` post-invoke.
- **Observation / alert.** `get_machinery_status` publishes `headerId`, `combineSettings`, `configure`, `delivered`, `grounded`. Grain-tank fill is **not** published and no proactive full-tank alert is emitted — C9-TANK-OBS (Medium), see [findings-and-fixes.md](findings-and-fixes.md#c9-tank-obs--420-bu-grain-tank-fill-is-not-observable-and-no-proactive-full-tank-alert-is-emitted).
- **Ledger / NAV.** Header purchase and factory options post `equipment` debit / `cash` credit and raise `fullConditionValueCents`; header switch hours/distance feed wear and fuel in the Night pass (`machinery-system.ts`).
- **Rejection / rollback.** `IMPLEMENT_INCOMPATIBLE`, `VALIDATION_ERROR` (settings out of bounds), `GRAIN_TANK_FULL` with `enablingTool: unload_grain`, header-scope refusal at activation with the required crop scope disclosed. Rejected calls return unchanged state.

## Best / worst

- **Best:** `grain_header_20ft` for soybean/wheat/oats/barley/canola/dry-bean or `corn_header_8row` for corn/corn_early/sorghum/sunflower; both `mount: combine`, 8 kph; matched header + in-window settings clears the base rotor loss.
- **Worst:** a mismatched header (18% loss + 5% dockage) or a header fitted to a non-combine power unit (`IMPLEMENT_INCOMPATIBLE`).

Back to the [pack index](README.md).
