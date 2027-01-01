# Findings and fixes

Audit of `prompts/extra-prompts/operations/14-qualification-daylight-gate-farmer.md` against the current tree and fixed-seed `--seed 1` probes. Severity is ordered from most to least actionable for an AI agent.

<a id="F1"></a>
## F1 (High) — Daylight is not enforced at explicit activation; an active order is never paused overnight

**Evidence**

- `operatorQualifiedForOperation` and `activateOperationWorkOrder` (`src/farmbench/tools/registry-work-order-activation.ts:536`) have no daylight check. Only the dispatcher's queue loop is guarded by `if (fieldHours > 0)` (`src/farmbench/engine/scheduler/index.ts:1224`).
- Seed-1 probe `probes/probe-gates.seed1.out` (`D_daylight_activation_gap`): at day 300 evening, `phaseCapacity.fieldHours = 0`; `activate_work_order` returned `code: "OK"` and the order became `status: "active"`, `operatorId: "W-owner"`. Evening and night ticks produced `progressPct: 0`; the order stayed `status: "active"` with the operator/machine held until day 301 morning, when it progressed 58.66%.
- `nightlyOperatorRelease` (`src/farmbench/engine/scheduler/carry-over.ts:493-503`) only releases operators from *paused* orders. An active order is not paused at night.
- Observed work-order slice flagged `daylightLegal: false`, but the tool returned no warning or pause (`src/farmbench/engine/observe-views.ts:3065`).

**Impact:** an agent can legally bind a hand and machine with no daylight hours left, making the order report active with zero progress and blocking those resources overnight. The agent cannot distinguish "bound and legal" from "bound but unable to work" without inferring it from `daylightLegal`.

**Fix**

1. In `activateOperationWorkOrder` (`src/farmbench/tools/registry-work-order-activation.ts`), compute `phaseCapacity(state.clock, capacityResourcesForState(state, resources, catalog?.equipment)).fieldHours` and refuse or queue a fresh binding when it is `<= 0` and `nightLightsForState(state)` is false. Use a registered code such as `DAYLIGHT_WINDOW_CLOSED` with `enablingTool: 'end_phase'` (or `advance_one_day`).
2. In the `runScheduler` active loop (`src/farmbench/engine/scheduler/index.ts:854-875`), when `fieldHours <= 0` and the order has a bound operator, pause it (`pauseWorkOrder(order, 'weather', 'daylight_closed', ...)`) or leave it `active` only if the tool document explicitly says active orders persist across night. Pausing is preferable so the status matches reality and resources are released.
3. Add a regression test: winter evening (day 300, `fieldHours = 0`), `activate_work_order` is refused/queued; an already active order is paused at night and resumes at morning.

<a id="F2"></a>
## F2 (Medium) — The 1.5x daily shift cap is bypassed by auto-dispatch

**Evidence**

- `operatorQualifiedForOperation` passes `order?.lastProgressHours ?? 0` to `workerWithinDailyShiftCap` (`src/farmbench/engine/scheduler/index.ts:308-311`). A newly queued order has `lastProgressHours === 0`, so the comparison is `hoursUsedToday + 0 <= shiftHours * 1.5`.
- `availableOperatorIds` applies the worker room check only when `clock.phase === 'night' && fieldHours > 0` (`src/farmbench/engine/scheduler/index.ts:2006-2028`), and `operatorQualifiedForOperation` has no owner-hours check.
- Seed-1 probe `probes/probe-limits.seed1.out`:
  - `A_daily_shift_cap_bypass`: worker seam `hoursWorkedToday = 12` (shift 8 x 1.5); `workerWithinDailyShiftCap(..., 0)` true, `operatorQualifiedForOperation` true; tick 1 bound the queued order; tick 2 progressed 72.05% with `lastProgressHours = 5.497`, total `17.497` h.
  - `A2_owner_daily_cap_bypass`: owner `workedHoursToday = 12` (cap 12); tick 1 bound `W-owner`; tick 2 progressed 72.05% with `lastProgressHours = 5.497`, total `17.497` h.

**Impact:** an agent that overworks the owner or a hand past the published shift band still gets one more phase of machine work (and more wage/fatigue accrual) in daylight, contradicting `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` and the `workerWithinDailyShiftCap` contract.

**Fix**

1. In `operatorQualifiedForOperation`, treat the requested hours for a fresh binding as `Math.min(fieldHours, HOURS_PER_ORDER_PHASE_TICK)` (or `order.lastProgressHours ?? HOURS_PER_ORDER_PHASE_TICK`) instead of `0` when calling `workerWithinDailyShiftCap`.
2. In `availableOperatorIds`, apply the owner-band and worker-band room checks in all phases (not only Night); reuse `ownerHoursAfterBinding(state)` for the owner and the same `HOURS_PER_ORDER_PHASE_TICK` reservation for hires.
3. Add a unit regression test asserting a hand and an owner at the 1.5x cap cannot bind a fresh queued order in the morning, and can after the seam clears at Night.

<a id="F3"></a>
## F3 (Low) — Status/readout tools omit the daylight, fatigue and qualification fields `get_observation` already publishes

**Evidence**

- Seed-1 probe `probes/probe-orientation.seed1.out`:
  - `get_action_capacity` (`src/farmbench/tools/registry/scheduler.ts:194`) computes `phaseCapacity` yet its returned payload has `hasDaylightHours: false`, `hasFieldHours: false`, `hasPhases: false`.
  - `manage_workforce action=status` (`src/farmbench/tools/registry/workforce.ts:237-280`) returns only `{workerId, specialty, minSkill, skill, certAttempts}` (`hasFatigue: false`, `hasSpendAuthority: false`, `hasCertifications: false`).
  - `get_work_orders` (`src/farmbench/tools/registry/observe.ts:507`) returns the raw order (`hasOperatorQualified: false`, `hasOperatorFatigue: false`, `hasDaylightLegal: false`), while `get_observation.workOrders` carries those fields (`src/farmbench/engine/observe-views.ts:3034-3050`).
- `get_observation` itself has the full data (`capacity.daylightHours`, `capacity.phases`, `readiness.crew[].fatigue`, `readiness.crew[].qualifiedOperations`, `owner.fatigue`), so this is a per-tool surface gap, not missing state.

**Impact:** an agent that plans through the capacity tool, roster-status tool or work-order list has to fetch the observation payload to see the gate inputs; the dedicated tool descriptions do not warn of the omission.

**Fix**

1. Add `daylightHours`, `fieldHours` and the four-phase `phases` request to the `get_action_capacity` payload (all are already computed locally).
2. Enrich `manage_workforce action=status` with `fatigue`, `spendLimitCents`, `certifications` and `qualifiedOperations` by reusing the same `crewReadiness` projection in `src/farmbench/engine/observe-views.ts:7045`.
3. Either document that `get_work_orders` is the raw persisted record and agents must use `get_observation.workOrders` for gate truth, or add an optional `?view=gate` enrichment that includes `operatorQualified`, `operatorFatigue` and `daylightLegal`.

<a id="F4"></a>
## F4 (Low) — Pre-existing focused-test drift around the CD-02 equipment-training gate is not covered by a regression pin

**Evidence**

- `bun test tests/unit/entity-readiness/workers-machine-operator-specialty.test.ts` — 19 pass, 6 fail; `tests/unit/engine/scheduler-cert-matrix.test.ts` — 11 pass, 2 fail. Failures assert the old expectation that a `machine_operator` specialty alone clears a machine operation (`operatorQualifiedForOperation` now correctly requires `equipment_training` through `equipmentOperationSafetyGate`).
- This is test drift rather than a product defect: the live predicate matches `lat.md/environmental-systems.md#Worker safety` and the CD-02 comment in `src/farmbench/engine/scheduler/index.ts:398-403`.

**Impact:** the focused suite for the qualification gate is noisy, so a future real regression in the cert gate could be hidden among known failures.

**Fix**

- Update the outdated expectations in `tests/unit/entity-readiness/workers-machine-operator-specialty.test.ts` and `tests/unit/engine/scheduler-cert-matrix.test.ts` to grant `equipment_training` to the positive fixtures and assert the new `REGULATORY_BLOCK` outcome for the negative fixtures.
- Re-run `bun test tests/unit/workerfixes-fatigue-specialty.test.ts tests/unit/engine/queue-discipline.test.ts tests/unit/entity-readiness/workers-machine-operator-specialty.test.ts`.


---

# Implementation status

Implemented and verified in the current tree. All four findings the audit
flagged are closed by code that enforces or publishes the gate end to end.

| Finding | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F1 Daylight not enforced at activation / no overnight pause | High | Implemented and verified | `src/farmbench/tools/registry-work-order-activation.ts` (`activateOperationWorkOrder`); `src/farmbench/engine/scheduler/index.ts` (`runScheduler` active loop); `src/farmbench/tools/tool-codes.ts` (`DAYLIGHT_WINDOW_CLOSED`) | `tests/unit/engine/qualification-daylight-gate.test.ts` (winter-evening activation refused `DAYLIGHT_WINDOW_CLOSED`; active order pauses `weather`/`daylight_closed`, operator released, resumes next morning); `probes/probe-fixes.seed1.out` (`F1_activation`, `F1_active_pause`, `F1_active_resume`) |
| F2 1.5x daily shift cap bypassed by auto-dispatch | Medium | Implemented and verified | `src/farmbench/engine/scheduler/index.ts` (`operatorQualifiedForOperation`, `availableOperatorIds`, new `remainingDailyHoursForOperator` and active-loop hour clamp) | `tests/unit/engine/qualification-daylight-gate.test.ts` (worker and owner at cap stay queued; same workers bind when under cap); `probes/probe-fixes.seed1.out` (`F2_worker_cap`, `F2_owner_cap`) |
| F3 Status readouts omit gate truth | Low | Implemented and verified | `src/farmbench/tools/registry/scheduler.ts` (`get_action_capacity` publishes `phases`; `daylightHours`/`fieldHours` verified present); `src/farmbench/tools/registry/workforce.ts` (`manage_workforce action=status` adds `fatigue`, `certifications`, `spendLimitCents`, `qualifiedOperations`, plus hire/shift fields); `src/farmbench/engine/observe-views.ts` (`workOrderGateView` exported); `src/farmbench/tools/registry/observe.ts` (`get_work_orders` spreads gate truth) | Same regression test file; `probes/probe-fixes.seed1.out` (`F3_capacity`, `F3_workforce_status`, `F3_work_orders`) |
| F4 Stale CD-02 focused-test expectations | Low | Implemented and verified for CD-02; residual unrelated failures recorded below | `tests/unit/entity-readiness/workers-machine-operator-specialty.test.ts` (positive fixtures grant `equipment_training`; new CD-02 negative test); `tests/unit/engine/scheduler-cert-matrix.test.ts` (CD-02 and fail-closed spend fixtures; till control asserts `REGULATORY_BLOCK` then `OK`) | `bun test tests/unit/engine/scheduler-cert-matrix.test.ts` → 8 pass, 0 fail; `bun test tests/unit/entity-readiness/workers-machine-operator-specialty.test.ts` → 24 pass, 2 fail (only the pre-existing/unrelated `FROST_RISK` failures MOS-03/MOS-04 from concurrent tree changes) |

## Intentional behavior changes

- `activate_work_order` now returns `DAYLIGHT_WINDOW_CLOSED` (registered code; `enablingTool: end_phase`) when `phaseCapacity(...).fieldHours <= 0` on a non-herd order. Previously it bound an operator and machine with zero daylight.
- An active work order now takes a weather-class pause (`paused_weather`, `pausedReason: daylight_closed`, operator released, machine held) on any phase with zero field hours instead of reporting `active` overnight. The morning resume path rebinds it when daylight returns.
- `operatorQualifiedForOperation` reserves one phase tick (`HOURS_PER_ORDER_PHASE_TICK`) for a fresh order at the daily cap and enforces the owner daily band; `availableOperatorIds` enforces both bands in every phase (night retains the published 1.5x overtime band). Active-order hours are clamped to the operator's remaining daily band so a tick cannot overrun the cap.
- `get_action_capacity` now includes the four-phase `phases` table (it already published `daylightHours`/`fieldHours` in the current tree); `manage_workforce action=status` exposes gate inputs; `get_work_orders` publishes the same gate truth as `get_observation.workOrders`.

## Residual notes

- The original audit probe scripts (`probe-gates.seed1.ts`, `probe-queue.seed1.ts`, `probe-limits.seed1.ts`) now fail against the current tree before reaching the scheduler because the current `manage_workforce` input schema rejects the probe's `role`/`workerId` hire args and the delegated-spend gate is fail-closed without `spendLimitCents`. This is unrelated to these fixes; fresh evidence is in `probes/probe-fixes.seed1.ts|out` and the new regression test.
- Two `workers-machine-operator-specialty` tests (MOS-03/MOS-04) fail with `FROST_RISK` on `hire_contractor`, an unrelated concurrent-tree change outside this report's findings.
- The old Vite/Astro tool-reference JSONs are now stale relative to the updated tool descriptions/readouts; they were not regenerated (per task constraints).
