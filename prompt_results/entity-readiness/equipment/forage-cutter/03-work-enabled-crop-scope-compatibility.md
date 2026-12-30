# Work enabled, crop scope and compatibility.

## Scope

Verify `checkMachineConfigure` and `headerCoversCrop` enforce `[alfalfa, cover_mix]` at activation: a mow or harvest order on corn, soybean or potato must be refused, not merely warned about. Check all four operations are reachable work orders with a compatible 75 hp tractor, 0.5 h attach and 8 kph travel accrual, operator qualification and crew-hours bound or queued with an actionable path, and that capacity follows 4.6 m width and `machineWorkRateFactor`. Confirm a committed, leased-out, grounded or laid-up cutter cannot be double-booked.

## Evidence class and reference run

- Evidence class: **source-verified**. No runtime probe was run.
- Reference run if probed: seed `farmbench`, `standard` ruleset, canonical opening state, 365-day horizon.

## Verdict for this stage

**Fully functional (source-verified), with one Low schema-drift note (F-04).** All four operations bind a 75 hp tractor, enforce crop scope at activation, charge attach/travel, qualify the operator and honour rate/condition scaling.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Crop scope enforced at activation, not a warning | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (`CROP_SCOPE_MISMATCH` for `mow_forage`/`rake_forage`/`terminate_cover`/`harvest` when bound implement `crop_scope` excludes crop; `enablingTool: configure_machine`) | source-verified | Corn/soybean/potato mow/harvest refused, not warned |
| `checkMachineConfigure` power + capability gate | `src/farmbench/engine/machinery.ts#checkMachineConfigure`: `IMPLEMENT_INCOMPATIBLE` on `powerHp < requiredPowerHp` (75) or `!implementCapabilities.includes(operation)` | source-verified | 75 hp utility tractor passes; smaller power units fail |
| `headerCoversCrop` | `src/farmbench/engine/machinery.ts#headerCoversCrop` — empty scope = unrestricted, non-empty must include crop | source-verified | `[alfalfa, cover_mix]` exact |
| Header-scoped refusal for harvest | `src/farmbench/tools/registry-work-order-harvest.ts` (`headerCompatibilityForCrop` → `IMPLEMENT_INCOMPATIBLE`) | source-verified | Wrong header/crop refused |
| Four reachable work-order operations | `harvest`: `createHarvestWorkOrder`/`activate_work_order`; `terminate_cover`: `createOperationWorkOrder` + `terminate_intercrop`; `mow_forage`/`rake_forage`: `src/farmbench/tools/registry-work-order-forage.ts` `manage_forage` `schedule` → `createOperationWorkOrder` with `effectData.kind = 'forage_field'` | source-verified | All four create real orders; type union `src/farmbench/engine/scheduler/work-orders.ts` includes them |
| Attach 0.5 h | `src/farmbench/engine/machinery.ts#ATTACH_SWITCH_HOURS` = 0.5; `resolveMachineBinding` → `switchHours`; scheduler debits `switchHoursPending` before field hours (`src/farmbench/engine/scheduler/index.ts`) | source-verified | Charged before progress |
| 8 kph travel accrual | `src/farmbench/engine/machinery.ts#FALLBACK_TRAVEL_SPEED_KMH` = 8 (mower `working_speed_kph` null); `#travelSpeedKphFor`; `switchKm = switchHours × speed` | source-verified | 0.5 h × 8 kph = 4 km per switch |
| Capacity follows 4.6 m and 5.5 ac/h | `src/farmbench/tools/registry-work-orders.ts` (`areaRateAcH` = catalog `acres_per_hour`; width from `working_width_m`); scheduler `productiveHours = hours × machineWorkRateFactor(machine.condition) × machineWorkRateFactor(attachment.condition) × (1 - slip)` | source-verified | Published rate + condition scaling |
| Operator qualification | `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` (owner fatigue/road gates; worker employed, specialist training, forbids foreman on harvest/spray as configured) | source-verified | Unqualified operator cannot bind |
| Crew-hours bound or queued | `capacityResourcesForState` (`crew = 1 + employed` hands), `bookingCrewSlots`, `DEFAULT_CAPACITY_RESOURCES` floor; orders queue when no slot (`activateOperationWorkOrder`) | source-verified | Queued rather than silently dropped |
| No double-booking | Scheduler `claimedMachineIds` claims one machine per pass; `machineCapabilityVerdict` refuses `outOfService`, `MACHINE_NOT_DELIVERED`, lease-expired (`reason: lease_expired`), `MACHINE_LAID_UP`, grounded (`MACHINE_OUT_OF_SERVICE`, `reason: grounded_until_serviced`), `DUE_SERVICE` | source-verified | Committed/leased-out/grounded/laid-up cutter cannot be bound |
| Harvest can use mower as implement | `src/farmbench/tools/registry-work-order-activation.ts#harvestImplementCoversCrop` | source-verified | **Low drift (F-04)**: accepts `header`/`specialist` only; a `mower` passed as `headerId` is refused "not a header"; mower works when mounted as attachment |

## Full trace

- Public tools: `configure_machine`, `activate_work_order`, `create_work_order`/`start_work_order` (and `manage_forage` for mow/rake), `terminate_intercrop`, `create_harvest_work_order`.
- Availability: `availableToolsForState`; operation domain `field_work`/`machinery`, phases `M/A/E`.
- Handler → engine: `createOperationWorkOrder` stamps `effectData` (`forage_field`/`terminate_crop`/`harvest_crop`), `areaRateAcH`; `machineCapabilityVerdict` gates activation and dispatch; scheduler `advanceWorkOrder` progresses `progressPct`; completion calls `applyFieldOperationCompletion` (forage/terminate) or `applyCropWorkOrderCompletion` (harvest).
- Persisted invariant: `workOrders` machine binding checked by `assertStateInvariants` (`work order must bind a machine and operator`; machine exists).
- Observation/alert: paused orders emit notices (`MACHINE_GROUNDED`, `FROZEN_GROUND`, `CROP_SCOPE_MISMATCH` reason) and the order carries `enablingTool`.

## Findings

- **F-04 (Low)** — the two `harvestImplementCoversCrop` helpers disagree: `machine-capability.ts` accepts `mower`; `registry-work-order-activation.ts` accepts only `header`/`specialist`. See [findings-and-fixes.md](findings-and-fixes.md).
