# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/extra-prompts/interaction/02-shared-scheduler-arbiter-farmer.md`. Every finding below cites either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe.

## F1 — HIGH — Starvation escape is defeated by same-tick preemption

**Evidence class:** `probe-verified (seed 1)` + `source-verified`.

**Observed:** `selectNextQueuedOrder` returns a priority-0 order created at tick 0 once its wait reaches `STARVATION_WAIT_TICKS = 40` (isolated probe: tick 39 → priority-9 order; tick 40 → `WO-LOW`). But through the live `runScheduler` loop, with a fresh priority-9 order queued every tick, `WO-LOW` stayed `status=queued`, `progress=0%`, `maxObservedProgress=0%` after 60 ticks (queued count 16).

**Root cause:** the dispatch loop (`src/farmbench/engine/scheduler/index.ts:1256`) selects `WO-LOW` and immediately activates it (`reserveWorkOrder`/`activateWorkOrder`, index.ts:1432-1433), then continues the `pendingQueued` loop. The next higher-priority queued order hits a capacity shortfall and calls `preemptQueuedOrder` (index.ts:1324), which calls `preemptForHigherPriority` (`src/farmbench/engine/scheduler/work-orders.ts:1682`). That function compares only `priority` — it has no awareness of queue age or of the starvation promotion, so it moves the freshly activated low-priority holder straight back to `queued` with 0 progress. The low order therefore never starts a tick in `active` and never advances.

**Fix:**
- `src/farmbench/engine/scheduler/work-orders.ts#preemptForHigherPriority`: add a guard so a candidate is not preempted when it was starvation-promoted (or has waited ≥ `STARVATION_WAIT_TICKS`). Thread `currentTick` through and check `queueWaitTicks(order, currentTick)` against the promotion state, or accept a `protectedOrderIds` set.
- `src/farmbench/engine/scheduler/index.ts#preemptQueuedOrder` (call site index.ts:1324): pass the starvation state; apply the same guard to the `paused_operator` branch.
- Minimal alternative: in `runScheduler`, after activating a starvation-promoted order in the queued loop, `break` the queued loop for that tick so preemption cannot undo the promotion before the next tick's active pass.
- Add a regression test under `tests/unit/engine/` that runs `runScheduler` with a continuous higher-priority feed and asserts the low-priority order reaches `progressPct > 0` after `STARVATION_WAIT_TICKS`.

## F2 — MEDIUM — Whole-farm plan does not feed the shared queue

**Evidence class:** `probe-verified (seed 1)` + `source-verified`.

**Observed:** `record_farm_plan` returned `OK`, `get_farm_plan_status` reported 1 plan, and `workOrders` remained `0` in both state and `get_observation`. `acreageByEnterprise: { crop: 40, livestock: 10 }` produced no orders.

**Root cause:** `src/farmbench/engine/farm-plan.ts#recordFarmPlan` (line 94) only appends `FarmPlan` to `state.extendedSystems.farmPlan.plans`; no scheduler module references `farmPlan`, and the only consumers are the credit/`farmPlanFiled` flags (`src/farmbench/tools/registry/finance-credit.ts:345`, `src/farmbench/tools/registry/finance.ts:1364`). This matches `lat.md/runner-scripts.md#Whole-farm planning and budgeting` (the plan is a record, not a rule), but the audit's "plan intake" expectation is unmet.

**Fix:** either add a `materialize_farm_plan` tool (or a `planId` argument on `plant_field`/`manage_herd_work`) that creates per-enterprise proposed/queued orders with `enterpriseId` and `priority` and links `planId`, or explicitly document in `lat.md/runner-scripts.md#Whole-farm planning and budgeting` and the `record_farm_plan` description that the plan is financial-only and never seeds the queue.

## F3 — MEDIUM — Crop work orders carry no enterprise identity; priority/enterprise not settable at booking

**Evidence class:** `probe-verified (seed 1)` + `source-verified`.

**Observed:** two `start_work_order` calls on `F-001` both reported `enterpriseId: "F-001"`, `domain: "crop"`, `priority: 0` in `get_observation`. `reorder_work_order` was the only way to change priority.

**Root cause:** `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder` (line 639) defaults `enterpriseId: input.enterpriseId ?? input.fieldId`; `createOperationWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1311`) does not supply `enterpriseId` or `domain`; the `start_work_order` schema (`schemaWithExtraArgs` in `src/farmbench/tools/registry/scheduler.ts:347`, keys from `src/farmbench/tools/input-schema-fallbacks.json`) has no `enterpriseId`, `domain` or `priority` field. Only `src/farmbench/engine/herd-work.ts:342` stamps a real enterprise (`enterpriseId: herd.id`, `domain: 'livestock'`). The `sortWorkOrders` enterprise round-robin therefore buckets crop orders by field, not by enterprise.

**Fix:**
- Add `enterpriseId`, `domain` and `priority` to the `start_work_order` schema and forward them through `createOperationWorkOrder` into `createWorkOrder`.
- For crop orders that omit an enterprise, default to a stable enterprise key (`'crop'`) rather than `fieldId`, or add an enterprise parameter to the crop work-order tools.
- Stamp apiary and custom_hire orders with their own enterprise ids.

## F4 — MEDIUM — Generic `activate_work_order` refuses instead of queueing when a machine/operator is bound

**Evidence class:** `probe-verified (seed 1)` + `source-verified`.

**Observed:** seed 1: `activate_work_order` for the first till order → `OK active`; activating the second till order on the same machine/operator → `MACHINE_BUSY`, leaving `WO-002` in `proposed` (not `queued`). The scheduler's arbitration queue cannot be populated on a single-machine farm through the generic path.

**Root cause:** `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` returns `MACHINE_BUSY` when `boundMachineIds(otherOrders).includes(machineId)` (line 1133) and `OPERATOR_BUSY` when the operator is bound (line 1147) *before* the phase-capacity queue branch at line 1159. By contrast, the field tools call `maybeActivateCropWorkOrder` → `activateCropWorkOrderCore` (`src/farmbench/tools/registry-work-orders.ts:2829,2987`), which converts capacity failures into `queueWorkOrder(order, 'phase_capacity')` and returns `QUEUED`.

**Fix:** in `activateOperationWorkOrder`, when the requested machine/operator is held by another order and the order is otherwise valid, queue it (`queueWorkOrder(order, 'resource_busy')`, return `QUEUED`) rather than refusing, so generic and field-tool paths agree. If refusal is intentional for direct activation, document it and point the agent at the field tools / `queue` path.

## F5 — LOW — Generic work orders are undated, so overdue bump/auto-cancel never fire

**Evidence class:** `source-verified`.

**Root cause:** `createOperationWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1311`) does not pass `dueDay` or `dueYearIndex` to `createWorkOrder`, and `start_work_order` has no `dueDay` input. `isOverdue` (`work-orders.ts`) returns `false` when `dueDay === null`, so the nightly `+1` overdue promotion and `OVERDUE_AUTO_CANCEL_DAYS` (carry-over.ts:128) only apply to orders created by the planting/herd/fish paths. The "stalled work does not pin queue head" guarantee in `lat.md/scheduler.md#Carry-over and resume` therefore does not cover generic field orders.

**Fix:** accept an optional `dueDay` on `start_work_order` / `start_work_order`-based tools (or derive the crop window's final day), and stamp `dueDay`/`dueYearIndex` on creation; alternatively state in the doc that overdue rules apply only to dated orders.

## F6 — LOW — No starvation telemetry or test; `lat.md` omits the fairness escape

**Evidence class:** `source-verified` (grep) + `probe-verified`.

`STARVATION_WAIT_TICKS` is not referenced anywhere under `tests/`. The observation exposes per-order `fairness`, but there is no counter/notice emitted when the escape fires (`selectNextQueuedOrder`), no per-enterprise queue summary, and `lat.md/scheduler.md` never mentions `STARVATION_WAIT_TICKS`.

**Fix:**
- Emit a `STARVATION_PROMOTED` event or increment a counter in `selectNextQueuedOrder` / `runScheduler`.
- Add a `schedulerFairness` aggregate (per enterprise: queued, active, completed, maxWaitTicks, preempted, starvationPromoted) to `buildObservation`/`get_action_capacity`, and add it to the reference-year artifact.
- Document `STARVATION_WAIT_TICKS` and the fairness block in `lat.md/scheduler.md`.

## F7 — LOW — Reference artifact cannot evidence per-enterprise progress

**Evidence class:** `artifact-verified`.

`docs/reference/scripted-year-baseline.json` seed 1 carries only aggregate attempt fields (`outcome`, NAV, `harvestedCropLots`, `finalHash`); it does not report per-enterprise work-order counts, wait times or completions, so it cannot certify the "prioritized without starvation" lens. The seed-1 attempt is also unprofitable with `harvestedCropLots: 0` (not itself an arbitration defect, but it limits what the artifact can show).

**Fix:** extend the reference artifact's attempt record with the `schedulerFairness` summary from F6.

## Summary

| ID | Severity | Finding | Fix location |
|---|---|---|---|
| F1 | High | Starvation escape undone by same-tick preemption | `work-orders.ts#preemptForHigherPriority`; `scheduler/index.ts#preemptQueuedOrder` |
| F2 | Medium | Whole-farm plan never seeds the queue | `farm-plan.ts#recordFarmPlan` / tool registry |
| F3 | Medium | Crop orders have no enterprise id; priority/enterprise not settable | `work-orders.ts#createWorkOrder`; `start_work_order` schema |
| F4 | Medium | `activate_work_order` refuses instead of queueing on busy resource | `registry-work-order-activation.ts#activateOperationWorkOrder` |
| F5 | Low | Generic orders undated → no overdue bump/auto-cancel | `registry-work-orders.ts#createOperationWorkOrder` |
| F6 | Low | No starvation telemetry/test; doc omits escape | `selectNextQueuedOrder`, `observe-views.ts`, `lat.md/scheduler.md` |
| F7 | Low | Reference artifact lacks per-enterprise fairness evidence | `scripts/reference-year.ts` / artifact schema |

## Implementation status (2026-12-31)

All seven findings were re-checked against the current tree and implemented.

### F1 — High — Starvation escape defeated by same-tick preemption

**Status:** Implemented and verified.

- Added `isStarvationProtected(order, currentTick)` in `src/farmbench/engine/scheduler/work-orders.ts` (queue age ≥ `STARVATION_WAIT_TICKS`), and used it in `selectNextQueuedOrder`.
- `preemptForHigherPriority(..., currentTick?)` now skips a holder that is starvation-protected.
- `preemptQueuedOrder(..., currentTick?)` in `src/farmbench/engine/scheduler/index.ts` filters protected candidates for both the active and `paused_operator` branches, and `runScheduler` passes `completedClock.ticks` at the live dispatch call site.
- Regression tests in `tests/unit/engine/shared-scheduler-arbiter.test.ts`: `continuous higher-priority arrivals cannot hold a low-priority order at 0%` and `preemption skips a starvation-protected holder`.
- Probe `/tmp/probe-starvation-fixed.ts` (seed 1 state, 60 ticks, priority-9 arrival every tick): `{"threshold":40,"lowStatus":"complete","lowProgressPct":100,"starvedNotice":true,"starvationPromoted":3,"promotedByEnterprise":{"crop":1,"livestock":2}}`. Before the fix the low order stayed `queued` at 0%.

### F2 — Medium — Whole-farm plan does not feed the shared queue

**Status:** Implemented and verified as a documented financial-only contract.

The report offered a choice between a new materialization path and an explicit contract statement. The existing `lat.md/runner-scripts.md#Whole-farm planning and budgeting` contract already defines the plan as "an optional agent-authored record ... never changes scoring"; that contract is kept and made explicit:

- `src/farmbench/tools/registry/farm-plan.ts` `record_farm_plan` description now states the plan "is a financial record only: it never creates, queues or prioritizes work orders — use plant_field, manage_herd_work or start_work_order to seed the shared scheduler queue."
- `lat.md/runner-scripts.md` states the same contract.
- Verified via `bunx lat check` (no errors on the added lines) and the existing `record_farm_plan` tests (plan status still reports the filed plan; workOrders remain empty by design).

### F3 — Medium — Crop work orders carry no enterprise identity; priority/enterprise not settable at booking

**Status:** Implemented and verified.

- `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder` now defaults `enterpriseId` to `input.domain ?? 'crop'` (real enterprise bucket instead of the field id).
- `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` reads `enterpriseId`/`enterprise_id`, `domain`, and `priority`, validates `domain` against `WORK_ORDER_DOMAINS` and `priority` as a non-negative integer, and forwards them into `createWorkOrder`.
- `start_work_order` in `src/farmbench/tools/registry/scheduler.ts` now declares `enterpriseId`, `enterprise_id`, `domain`, `priority`.
- `src/farmbench/tools/input-schema-fallbacks.ts#AUDITED_TOOL_ARG_KEYS` classifies the new keys as honoured, so the root-caller-trust boundary accepts them.
- Regression test `start_work_order accepts enterpriseId, domain, priority and dueDay` asserts all three fields reach the persisted order.
- Updated the stale `p1-enterprise-arbitration` assertion for the new default enterprise key (`crop`).
- Intentional behavior change: previously-created crop work orders carry `enterpriseId: "crop"` instead of the field id. This changes scheduler bucketing/state hashes and therefore stales the committed reference artifact (see F7).

### F4 — Medium — Generic `activate_work_order` refuses instead of queueing when a machine/operator is bound

**Status:** Implemented and verified.

- `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` now queues a valid order (`queueWorkOrder(order, 'resource_busy')`, result `QUEUED`) when the requested machine, attachment, or operator is already bound, instead of returning `MACHINE_BUSY`/`OPERATOR_BUSY`. The existing phase-capacity saturation branch shares the same queueing result.
- Regression tests: `tests/unit/engine/shared-scheduler-arbiter.test.ts` `activate_work_order queues instead of refusing when the machine is bound`, updated `tests/unit/runner/field-tool-matrix.test.ts` tillage case, and updated `tests/unit/entity-readiness/equipment-row-hoe.test.ts` RH-008 double-booked hoe case.
- Stale tests encoding the old `MACHINE_BUSY` contract were replaced, not deleted.
- Intentional behavior change: `activate_work_order` now returns `QUEUED` with `queuedReason: 'resource_busy'` instead of `MACHINE_BUSY`/`OPERATOR_BUSY`.

### F5 — Low — Generic work orders are undated, so overdue bump/auto-cancel never fire

**Status:** Implemented and verified.

- `start_work_order` declares optional `dueDay`; `createOperationWorkOrder` validates it (positive safe integer or null) and stamps `dueDay` plus `dueYearIndex: state.clock.yearIndex` into `createWorkOrder`.
- Verified by `start_work_order accepts enterpriseId, domain, priority and dueDay` (asserts `order.dueDay === 120`).
- Dated generic orders now enter the existing nightly overdue bump and auto-cancel paths.

### F6 — Low — No starvation telemetry or test; `lat.md` omits the fairness escape

**Status:** Implemented and verified.

- `runScheduler` emits a deduplicated `STARVATION_PROMOTED` notice when the age escape dispatches an order, and records promotions in `ResumeTelemetry`.
- `src/farmbench/engine/scheduler/carry-over.ts` adds `starvationPromoted`, `starvationPromotedByEnterprise`, `recordStarvationPromotion`, and `schedulerFairnessSummary` (per enterprise: queued, active, completed, preempted, starvationPromoted, maxWaitTicks).
- `buildObservation` (`observe.ts`/`observe-views.ts`) and `get_action_capacity` (`tools/registry/scheduler.ts`) publish `schedulerFairness`.
- `src/farmbench/engine/state/invariants-extra.ts` validates the new telemetry fields.
- `lat.md/scheduler.md#Scheduling loop` now documents `STARVATION_WAIT_TICKS`, `isStarvationProtected`, the `fairness` block, the `schedulerFairness` aggregate, and the `STARVATION_PROMOTED` notice.
- Regression tests in `tests/unit/engine/shared-scheduler-arbiter.test.ts` assert the notice, telemetry counters and observation/capacity blocks.
- Artifact note: `src/farmbench/api-manifest.json` was not regenerated (per scope guardrail); new exports (`isStarvationProtected`, `recordStarvationPromotion`, `schedulerFairnessSummary` and its summary types) will be recorded the next time `bun run api:manifest` runs.

### F7 — Low — Reference artifact cannot evidence per-enterprise progress

**Status:** Implemented in the generator; committed artifact stale (blocked by the 365-day run, not by code).

- `src/farmbench/runner/scripted.ts#ScriptedRunResult` now carries `schedulerFairness`.
- `scripts/reference-year-common.ts#computeReferenceAttempts` includes `schedulerFairness` on every fresh attempt and the attempt schema accepts it (optional for the pre-existing committed rows).
- `scripts/check-reference-year.ts` still compares only the original fields, so the committed artifact remains valid to read.
- The committed `docs/reference/scripted-year-baseline.json` was intentionally **not** regenerated: a fresh 365-day run was not possible in this environment (documented limitation). Its attempt rows therefore do not yet carry `schedulerFairness`, and the F3 default-enterprise change plus F1/F4/F5 behavior changes mean its `finalHash` drift check will report drift until `bun run reference:year` is re-run in a full environment. Comparability impact: the seed-1 `finalHash`/NAV numbers are no longer directly comparable with the current tree.
