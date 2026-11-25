# Stage 3 — Work orders and labor

## Intent and design citations

`lat.md/scheduler.md#Work orders`, `#Scheduling loop`, `#Capacity`, and `#Carry-over and resume` define creation, binding, qualification, progress, and resume. `lat.md/simulation.md#Phase clock` defines 5/4/4 interactive rounds and non-interactive Night. `lat.md/tool-domains.md#Schema fallbacks` defines the public argument surface.

## End-to-end trace

| Dimension | Status | Current evidence |
|---|---|---|
| Public schema / registration | Works | `start_work_order`, `activate_work_order`, `pause_work_order`, `resume_work_order`, `cancel_work_order`, `reorder_work_order`, `set_resume_conditions`, `get_work_order_resume`, `verify_field`, and `get_action_capacity` are registered in `src/farmbench/tools/registry/scheduler.ts`. Generated schemas include machine/operator/work-order IDs through `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:346`). |
| Availability | Works for ordinary solo work | None of these tools requires an employed worker. `W-owner` is a valid operator. Owner-only farms retain one schedulable crew slot. |
| Dispatcher route | Partial | Direct `harvest_field`, `spray_field`, `bin_entry`, and `manage_livestock` are capability-gated (`src/farmbench/runner/dispatcher.ts:1037`). Generic scheduler tools are not, so the same work can be activated/resumed around the gate. See F03/F04. |
| State mutation | Works with defects | Work orders move proposed → queued/reserved → active → complete; scheduler progress posts fuel/wear and completion effects (`src/farmbench/engine/scheduler/index.ts:343`, `:1489`). Rejected planting can leave a proposal, and invalid activation can become a queued order. See F13. |
| Scheduler / capacity | Partial | `capacityResourcesForState` yields one solo operator; `schedulableCrewSlots` holds one slot for overhead but preserves one binding (`src/farmbench/engine/scheduler/capacity.ts:244`). Active known operators are re-checked, but unknown operators and blocked capabilities bypass qualification. |
| Round budget | Works, with horizon seam | Morning/afternoon/evening budgets are 5/4/4, reflection is 3, and a batch is at most 12 calls (`src/farmbench/engine/clock.ts:20`; `src/farmbench/runner/limits.ts:13`). Exhaustion is visible through `phaseClosed`; it can also cross the attempt horizon. See F05. |
| Night settlement | Works | Scheduler runs before labor/markets/finance in canonical order (`src/farmbench/engine/tick.ts:26`). Completion, carry-over, auto-cancel, and fuel/wear postings run on the normal phase cascade. |
| Observation | Partial | Proposed, queued, paused, machine-breakdown, and qualification states are projected with enabling tools (`src/farmbench/engine/observe-views.ts:1684`). A recovered owner pause has no specific recovery hint. |
| Invariants | Works structurally | Work-order transitions, coverage, bindings, ledger balance, and owner seams are validated. The invariants do not require a bound operator to exist or a machine to be operation-capable, so semantic bypasses remain valid state. |
| Economics | Partial | Progress posts real costs, but the wrong bound machine changes fuel/wear and direct verification bypasses machine/owner cost. See F02/F06/F14. |
| 365-day feasibility | Partial | The shipped driver completes planting and harvest in its 365-day loop and the artifact records one harvested lot. Current source does not make the qualification, capacity, or economics strict enough to certify the persona. |

## What works

- `maybeActivateCropWorkOrder` normally binds a free machine/operator or queues instead of charging a permanently proposed order (`src/farmbench/tools/registry-work-orders.ts:1447`).
- The active scheduler re-checks a known `W-owner` for unavailability/fatigue and pauses with `paused_owner_injury` (`src/farmbench/engine/scheduler/index.ts:448`).
- Queued work can auto-bind later, and repaired-machine pauses have a dedicated recovery path (`scheduler/index.ts:1025`).
- Round exhaustion is no longer silent: envelopes carry `roundsUsed`, `roundsLeft`, `phaseClosing`, `ROUND_BUDGET_LOW`, and `phaseClosed` diagnostics (`src/farmbench/runner/dispatcher.ts:584`, `:642`).
- Rejected read-only reflection calls do not consume reflection rounds, closing prior N1.

## Broken or missing

### F02 — High — operation capability is not enforced on the bound machine

The activation gate accepts a non-harvest/non-spray machine when the fleet owns some capable unit, and queued dispatch performs no capability check. The shipped utility-tractor harvest path is the concrete consequence. This also lets a grain truck satisfy planting and understates implement wear.

### F03 — High — `blockedCapabilities` are bypassed by generic work-order paths

`OWNER_CAPABILITY_TOOLS` maps only four direct tools (`src/farmbench/engine/owner-exposure.ts:137`). `operatorQualifiedForOperation` checks owner unavailability and fatigue, not `blockedCapabilities` (`src/farmbench/engine/scheduler/index.ts:218`). `activate_work_order`, `start_work_order`, and `resume_work_order` therefore let a convalescent owner perform heavy/chemical/livestock work that the direct tool would reject. Existing harvest/spray orders can also be resumed around the direct-tool gate.

### F04 — High — `resume_work_order` accepts a fabricated operator

The handler requires only a non-empty operator string (`src/farmbench/tools/registry/scheduler.ts:1110`). It does not verify that the operator is `W-owner` or an employed worker, does not check injury/fatigue/busy state, and hard-codes `operatorAvailable: true` in its resume context (`scheduler.ts:1231`). In `runScheduler`, an unknown operator sets `knownOperator = false`, so the qualification re-check is skipped and the owner capacity multiplier is not applied (`src/farmbench/engine/scheduler/index.ts:448`). A paused order can therefore progress under an invented identity, even while the real owner is unavailable.

### F05 — High — terminal horizon guard is incomplete

The plain `end_phase` guard applies only when `wake_in_days` is absent and the phase is evening/night (`src/farmbench/runner/dispatcher.ts:1195`). `parseSleepRequest` returns null for `wake_in_days:1` (`src/farmbench/runner/phase-controller.ts:53`), so that request takes the normal cascade without the terminal guard. `advance_one_day` has no at-terminal guard (`dispatcher.ts:1251`), and `invokeBatch` treats only `end_phase`/`end_day` as final-only, so two `advance_one_day` calls can execute in one batch (`dispatcher.ts:1571`). `clampSleepToHorizon` returns at least one day even when zero remain (`dispatcher.ts:724`), and budget auto-close advances directly (`dispatcher.ts:664`). A normal final-day transition to the target morning is correct; the defect is that these routes can advance again once the target is reached, after which season scoring uses the overshot state (`src/farmbench/season/attempt.ts:471`).

### F06 — High — owner hours are not a single enforced budget

`advanceOwnerWellbeingTick` adds a hard-coded two hours for every active or paused order with an operator (`src/farmbench/engine/labor-system.ts:576`). It does not use planned or productive hours, counts paused/no-progress work, and can miss an order that completed before the labor pass. Direct chores, `verify_field` base work, pivot service, and ancillary income do not consistently add owner hours. With one solo slot, ordinary field work contributes at most six reported hours/day, below `SUSTAINABLE_DAILY_HOURS = 10`; `heroScheduleDetected` has no production caller (`src/farmbench/engine/wellbeing-system.ts:222`).

### F13 — Medium — rejected or invalid work creation can still mutate state

When no serviceable machine exists, `bindRunnableCropWorkOrder` returns the proposal-bearing state with `NO_CAPABLE_EQUIPMENT` (`src/farmbench/tools/registry-work-order-zones.ts:269`). `createPlantingWorkOrder` propagates that state, leaving an order the agent must discover and cancel. Separately, `maybeActivateCropWorkOrder` converts any activation failure into `QUEUED` (`src/farmbench/tools/registry-work-orders.ts:1511`), including hard label, capability, and binding failures; queued dispatch does not re-run all of those gates.

### F14 — Medium — `verify_field` bypasses owner gates and stated machine cost

`verify_field` accepts `W-owner` without checking unavailability, fatigue, or `blockedCapabilities`, then synthesizes and completes a verification order immediately (`src/farmbench/tools/registry/scheduler.ts:509`). Its description says it consumes machine condition, but the handler never calls `applyMachineWear` or posts fuel. Base verification hours are not added to owner hours; only missing-record rework adds hours through `priceMissingRecord` (`src/farmbench/tools/registry/scheduler-verification.ts:47`).

## Exact fix direction

- Enforce operation capability on the exact bound machine and on every auto-binding/resume path; count only operable power units/self-propelled machines as slots.
- Add a shared `requiredOwnerCapabilityForOperation` check to activation, queued dispatch, resume, and `operatorQualifiedForOperation`.
- Require `operatorId` to resolve to `W-owner` or an employed, available worker; reject unknown identities before state mutation.
- Apply one horizon check to every phase/day/sleep transition, including budget auto-close; never clamp a zero-day remainder up to one.
- Create one owner-labor ledger fed by planned/productive field hours and direct chores; enforce remaining daily hours/rest policy before new work.
- Make crop-work creation transactional and queue only capacity failures, never hard safety/identity/capability rejections.
- Route verification through the same owner/machine gates and post its actual hours, fuel, and wear once.

## Stage verdict

**PARTIAL.** The ordinary `W-owner` loop works and round exhaustion is observable. Machine capability, injury gates, operator identity, owner-hour accounting, and horizon enforcement are not strict enough for a trustworthy solo benchmark.
