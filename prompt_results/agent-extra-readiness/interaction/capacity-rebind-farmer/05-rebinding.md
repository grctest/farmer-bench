# 05 Rebinding — capacity growth reaches dispatch

**Verdict:** works. The scheduler recomputes resources from state on every tick; the same seed-1 morning dispatches two till orders and progresses both after hiring a qualified hand and buying a second tractor/implement, versus one on baseline. Two friction points remain: `proposed` orders are never auto-dispatched, and the first freezing Night zeroes idle machines.

**Evidence:** `source-verified`, `runtime-probed` (`probe-02`, `probe-03`).

## Where capacity is rebound

- `createSession` (`runner/dispatcher.ts:416-448`) passes the `capacityResources` base into `createStandardSystems`; the systems hold the *base*, not a snapshot of counts.
- `createSchedulerSystem` (`scheduler/index.ts:2309-2323`) recomputes `resources = capacityResourcesForState(state, options.resources, options.equipment)` and `capacity = phaseCapacity(completedClock, resources)` on every tick.
- `runScheduler` (`scheduler/index.ts:660-718`) re-derives `effectiveResources`, `reserveHours`, `crewAfterReserve` and `bookingCrewSlots`; the queued-order loop recomputes `availableSlotsFor(effectiveResources, usedMachineIds.size, usedOperatorIds.size, bookingCrewSlots)` at lines 1281 and 1361.
- `activateOperationWorkOrder` (`registry-work-order-activation.ts:1120-1165`) uses the same `schedulableCrew` and returns `QUEUED` when bound machines or operators reach the cap.

There is no code path that captures `DEFAULT_CAPACITY_RESOURCES` or the session's base and reuses its counts after state changes.

## Same-window probe (seed 1, day 1 morning)

`probe-02-dispatch-rebind.seed1.out` starts every branch on day 1 morning (a fresh session resets the 10-round-per-phase budget without advancing the clock), creates two `till` orders on `F-001`, activates them with the available tractors/operators, and runs one `end_phase`:

| Branch | `crew` / `machines` before | Activation 1 | Activation 2 | After one phase |
|---|---|---|---|---|
| Baseline | 1 / 10 | `OK` (row_crop_tractor_150, W-owner) | `MACHINE_BUSY` | 1 progressed (72.1%); second still `proposed` |
| Buy-only (`roller` + configure utility tractor) | 1 / 11 | `OK` (utility_tractor_75, W-owner) | `MACHINE_BUSY` | 1 progressed; slot count unchanged (`schedulableCrew: 1`) |
| Hire + specialty + cert + PPE + tractor/subsoiler | 2 / 12 | `OK` (row_crop_tractor_150, W-owner) | `OK` (M-1, W-1) | **2 progressed** (72.1%, 72.3%) |

The expanded branch dispatches both orders in the same window: capacity grew (crew 1 → 2, machines 10 → 12) and dispatch grew with it. The buy-only branch proves the binding constraint was crew, not machine count: adding a machine did not widen dispatch.

`probe-03-phase-recompute.seed1.out` confirms the counts are re-derived across phases within the day: crew 2 and machines 11 remain visible in afternoon and evening after the mid-day purchase.

## What is still broken for an agent

### 1. `start_work_order` creates a `proposed` order that never dispatches (F-05)

`start_work_order` (`registry/scheduler.ts:347`) calls `createOperationWorkOrder(..., undefined)` and returns the order with status `proposed`; the scheduler loop only processes `active` and `queued` orders (`runScheduler`, `index.ts`). Probe 04: a `proposed` order remained `proposed` before and after an `end_phase` tick. `lat.md/scheduler.md:102` says crop-work tools "bind a runnable machine/operator or queue work rather than charging a `proposed` order that never runs" — that is true for `plant_field`/`spray_field` (they go through `bindRunnableCropWorkOrder`), but `start_work_order` is the generic path an agent will reach for and it produces exactly that dead proposal. No `enablingTool` is returned to say "call activate_work_order".

### 2. The documented governing-constraint readout is dead (F-02)

`capacityTruthView` (`capacity.ts:1052`) and `governingConstraintForWorkOrder` (`capacity.ts:981`) would tell the agent "crew-limited" vs "machine-limited". Neither is surfaced in `get_action_capacity`, observation, a UI, or the API barrels. Probe 04 shows `get_action_capacity` has no `governingConstraint`/`bindingConstraint` key.

### 3. Winter lay-up silently removes newly bought capacity (F-04)

After a Day-1 Night pass, probe 03's next-morning readout is `machines: 0`, `schedulableMachines: 0`; all idle machines are stamped `laidUp` for the year (`machinery-system.ts#applyMachineLayUp`). `machineLaidUpForYear` (`machinery.ts:778`) then excludes them from `capacityResourcesForState` and `activate_work_order` returns `MACHINE_LAID_UP` until `unlay_machine` is called (which requires leaving the reflection window with `end_day`).

### 4. `activate_work_order` rejects snake-case `attachment_id` (F-07)

`probe-04-surface-gaps.seed1.out`: `activate_work_order {..., attachment_id: 'chisel_plow_12ft'}` returns `VALIDATION_ERROR` ("must NOT have additional properties"), while the handler reads both `attachmentId` and `attachment_id` (`registry-work-order-activation.ts:1366`), and the fallback registry lists only `attachmentId`. Every other field-work tool accepts both cases.

## Fixes

- `start_work_order`: either mirror the crop-tool behaviour (`bindRunnableCropWorkOrder`) or return `enablingTool: 'activate_work_order'` and a clear status wording (`proposed — not scheduled until activate_work_order is called`). Never leave the agent to discover this by seeing a zero-progress order.
- Surface `governingConstraint` (or a compact `bindingConstraint`) in `get_action_capacity` from `availableSlotsFor` plus the resource counts, and/or wire `capacityTruthView` into an observation slice.
- For `applyMachineLayUp`, skip machines purchased in the last week (or surface a `MACHINE_LAY_UP` warning and `laidUpMachines` count in `get_action_capacity`); the current notice is once-keyed and easy to miss in a long notice list.
- Normalise argument aliases in the `activate_work_order` fallback schema (add `attachment_id`/`header_id`) and keep handler/schema in sync.
