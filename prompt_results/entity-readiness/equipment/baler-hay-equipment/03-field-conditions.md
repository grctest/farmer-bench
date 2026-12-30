# 3. Best and worst field conditions

## Scope

Trafficability gate for a bale order, `machineGrounded` / `GROUNDED_CONDITION`, the weather wear multipliers (mud ×2.5, frozen ×1.6, forced ×1.5), and the windrow-moisture + forecast disclosure the agent sees before committing.

## Evidence matrix

| Requirement | Exact source symbol(s) | Evidence class | Result |
|---|---|---|---|
| Wet/muddy field refuses a bale order unless forced | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (1100: `isTrafficable(field.soil) \|\| trafficOverride` → `workWindowGateForOrder`); `src/farmbench/engine/work-windows.ts#workWindowGateForOrder` (340) | source-verified | Pass (`outdoor` window, trafficability gate) |
| Grounded machine cannot work | `src/farmbench/engine/machinery.ts#machineGrounded` (767), `GROUNDED_CONDITION` (640); `scheduler/index.ts` dispatch guard; `machinery-system.ts` grounded pause | source-verified | Pass |
| Mud ×2.5 / frozen ×1.6 / forced ×1.5 wear | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` (166; `MUD_WEAR_MULTIPLIER 2.5`, `FROZEN_WEAR_MULTIPLIER 1.6`, `FORCED_WORK_WEAR_MULTIPLIER 1.5`) | source-verified | Pass |
| Multiplier reaches the Night wear write | `src/farmbench/engine/machinery-system.ts` wear pass (`applyMachineWear(machine, { hours, wearFactor, weather })`) | source-verified | Pass |
| Windrow moisture + forecast visible before commit | `src/farmbench/engine/forage.ts#projectForageWindrows` (632), `forageCutWindow` (1348); `manage_forage status`; `src/farmbench/engine/observe.ts#buildObservation` (5509; forage windrows + cutWindow) | source-verified | Pass |
| Best case: dry firm field + dry windrow + no rain | `projectForageWindrows` returns `moistureBandReason` and bale-window estimate | source-verified | Pass (advisory projection, `advisory` basis) |
| Worst case: rained-on windrow | `advanceCuring` (574–590): rain rewets +9 and −6 quality; `foragePriceFactor` rained haircut | source-verified | Pass |
| Forced-work uplift on the work order | `trafficOverride` → `forcedWorkWeatherContext` in scheduler cost posting | source-verified | Pass |

## End-to-end trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `manage_forage status` (windrows + bands + cutWindow), `get_observation` (forage windrows), `createOperationWorkOrder` trafficability gate on `manage_forage schedule`/`start_work_order`. |
| Registration / availability | `forageToolEntries` / `schedulerToolEntries`; `get_observation` is `*`. |
| Handler | `createOperationWorkOrder` evaluates `workWindowGateForOrder(state, operation, isTrafficable(field.soil) \|\| trafficOverride, ...)`; refusal returns `data.day`, `restartDelayHours`, `enablingTool`. |
| Engine mutation | `workWeatherContext` derives water fraction/temperature; `weatherWearMultiplier` feeds `applyMachineWear`; `terrainFuelUplift` feeds burn. |
| Scheduler / Night caller | `createSchedulerSystem` dispatch; `createMachinerySystem` per-tick wear pass and `frozenPaused`/`grounded` pause notices. |
| Persisted state & invariants | `field.soil` (trafficability), `machine.condition`, `machine.mudWorkHours`, `weatherWearDeltaPct`. |
| Observation / alert | `FROZEN_GROUND`, `MACHINE_GROUNDED` notices; `mechanical` plan alerts. |
| Ledger / NAV settlement | Wear writes flow to `postWorkOrderCosts` (`repairs` debit) and `withRecomputedResale` NAV. |
| Exact source symbol(s) | `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`; `src/farmbench/engine/machinery.ts#weatherWearMultiplier`, `#machineGrounded`, `#GROUNDED_CONDITION`; `src/farmbench/engine/forage.ts#projectForageWindrows`; `src/farmbench/engine/observe.ts#buildObservation`. |

## Detail

- The agent can read the windrow moisture band, the safe band, the forecast cut window and the wet-risk from `manage_forage status` before committing. That satisfies the "real window decision" requirement for the 1.5 m pass.
- Trafficability is enforced at order creation and re-checked at dispatch; forcing costs extra wear (×1.5) and fuel (+10%).
- A wet/muddy field also raises the wear multiplier (×2.5) on any forced pass.

## Stage status

**Fully functional (source-verified).** No runtime probe.
