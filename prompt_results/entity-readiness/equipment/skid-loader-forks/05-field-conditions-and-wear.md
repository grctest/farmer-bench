# Stage 5 — Field conditions and wear

Question: do `applyMachineWear`, `weatherWearMultiplier`, `machineGrounded` and
`GROUNDED_CONDITION` apply the published mud/frost/forced-site factors to
`skid_loader_forks`, and is 5 L/h fuel from the loader's 70 L tank debited
against the correct machine?

## Verdict gate

**Partially functional** (source-verified): weather/wear/grounding are live for
the machine pair, but the overload wear uplift is unreachable and the
attachment is stamped with a phantom 70 L tank.

## Evidence matrix

| Gate | Fact | Source symbol | Evidence |
|---|---|---|---|
| Wear | `applyMachineWear` subtracts `min(5, hours * wearFactor * 0.1 * weatherMultiplier * (1 + overloadUplift))` condition, adds `engineHours`, recomputes resale | `src/farmbench/engine/machinery.ts#applyMachineWear` | source-verified |
| Weather multipliers | mud (`waterFraction >= 0.85`) ×2.5; frozen (`temperatureC < 2`) ×1.6; forced-site (`trafficOverride`) ×1.5 — multiplied and rounded | `machinery.ts#weatherWearMultiplier` | source-verified |
| Cold wear multiplier | `COLD_WEAR_MULTIPLIER = 4`; tick `wearFactor = (freezing ? 4 : 0.5) * (1 + fuelQualityUplift) * (1 + foulingUplift)` | `machinery.ts#COLD_WEAR_MULTIPLIER`; `machinery-system.ts#createMachinerySystem` | source-verified |
| Grounding | `GROUNDED_CONDITION = 40`; `machineGrounded(condition < 40)`; `machineWorkRateFactor` returns 0 below 40; grounded machine pauses its order and emits `MACHINE_GROUNDED` | `machinery.ts#GROUNDED_CONDITION`, `#machineGrounded`, `#machineWorkRateFactor`; `machinery-system.ts` | source-verified |
| Weather context | `workWeatherContext` reads the order's field soil/weather; `trafficOverride` sets the forced multiplier | `src/farmbench/engine/machinery-system.ts#workWeatherContext` | source-verified |
| Which machines wear | Night per-machine loop matches both the bound power unit (`order.machineId`) and the working attachment (`workingMachineId` = `order.configuredAttachmentId`, then `bound.attachmentId`, then `bound.configure.attachmentId`). For a loader with forks configured, the forks machine matches and receives `applyMachineWear` | `machinery-system.ts#workingMachineId`, `#createMachinerySystem` | source-verified |
| Fuel burn unit | `skid_loader` catalog: `fuel_l_per_hour: 5`, `fuel_capacity_l: 70`; `fuelRateLPerHour` returns 5; `machineFuelBurnL(hours, 5, uplift)` → 5 L/h | `equipment.json`; `machinery-system.ts#fuelRateLPerHour`; `machinery.ts#machineFuelBurnL` | source-verified |
| Fuel debited to loader | Only the power unit (`isPowerUnit = boundId === machine.machineId`) draws tank fuel in the Night pass: `fuelBurnAgainstReserve(machine.fuelTankL, burnL)`; the forks (`isPowerUnit=false`) draws 0 and so does not drain the loader's tank | `machinery-system.ts#createMachinerySystem` | source-verified |
| Tank default | `loaderFuelStamp` stamps `fuelCapacityL`/`fuelTankL` `defaultFuelCapacityL('loader') = 70` on every `kind: 'loader'` machine, including `skid_loader_forks` whose catalog row has `fuel_capacity_l: null`; `fuelCapacityFor` reads catalog and returns null for the forks | `src/farmbench/tools/registry/machinery.ts#loaderFuelStamp`; `machinery-system.ts#fuelCapacityFor`; `machinery.ts#defaultFuelCapacityL` | source-verified |
| Terrain fuel uplift | `terrainFuelUplift` adds 0.15 mud / 0.05 frozen / 0.10 forced on top of burn | `machinery.ts#terrainFuelUplift` | source-verified |
| Overload wear | `applyMachineWear` supports `loadT`/`ratedLoadT` uplift via `loaderOverloadWearUpliftPct`; the Night call passes only `{hours, wearFactor, weather}`, and no work-order `actualLoadT` exists → uplift is always 0 | `machinery.ts#applyMachineWear`; `machinery-system.ts` | source-verified |
| Persisted state | `condition`, `engineHours`, `mudWorkHours`, `weatherWearDeltaPct`, `fuelTankL`, `odometerKm` on `MachineState` | `state/land-state.ts`; `machinery.ts#applyMachineWear` | source-verified |
| Invariants | machine condition finite 0..100, resale non-negative; fuel/odometer checked at invariant sweep | `invariants.ts` | source-verified |

## Complete trace

- **Public tools**: `activate_work_order` (starts work) then scheduler advances
  to completion; `refuel` / `get_machinery_status`.
- **Registration / availability**: scheduler tools phase `M/A/E`; machinery
  status `*`.
- **Handler / engine**: `createSchedulerSystem` progress hook computes
  `burnLitres = workOrderFuelBurnL(...)` and wear; Night's machinery system
  applies `weatherWearMultiplier`, `applyMachineWear` and fuel tank draw.
- **Scheduler / Night caller**: `machinerySystem` tick (`applyMachineWear`,
  `fuelBurnAgainstReserve`) and `applyMachineOdometer` (unconditional).
- **Persisted state / invariants**: `condition`, `engineHours`, `mudWorkHours`,
  `fuelTankL`, `odometerKm`.
- **Observation / alert**: `get_machinery_status` exposes `mudWorkHours`,
  `weatherWearDeltaPct`, `fuelTankL`, `lowFuelReserve`, `grounded`,
  `coldStartRiskPct`; alerts fire for mud ≥ 2 h, cold-start risk ≥ 25%, low
  reserve, grounding.
- **Ledger / NAV**: fuel is expensed at refuel (on-board tank regime); wear
  posts `repairs`/`cash` at `postWorkOrderCosts` (0.01¢ per wear point).
- **Evidence class**: source-verified.

## Gaps recorded

- `F-SLF-04` (Medium): `loaderFuelStamp` gives `skid_loader_forks` its own 70 L
  tank although the catalog publishes no tank. The forks therefore enters the
  `inFuelRegime`/cold-start path independently of the loader (`coldStartRiskPct`
  for the forks), is independently refuelable, and puts a phantom tank on an
  attachment whose fuel is supposedly the loader's.
- `F-SLF-02` (High): overload wear uplift never fires because no load is carried
  on the work order or the Night call.
- A construct order's `fieldId` is a synthetic default, so the mud/frozen
  trafficability multipliers read an unrelated field's soil rather than the
  construction site (unless a site field is chosen).
