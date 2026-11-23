# Findings and fixes — qualification / fatigue / daylight operator gating

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher probe that produced the observed result. Probe outputs are summarized in [README.md](README.md) and stored under [probes/](probes/). No Critical finding was confirmed: the booking/auto-dispatch gates for spray, haul and fresh fatigue bindings do fire; the defects are in *what the qualification helper checks* and in *already-bound* orders.

---

## F1 — High: the qualification helper has no skill, specialty, fatigue or authority gate for most operations

**File/symbol:** `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation:181-222`. After the employed check, it gates only `spray` (two certs, lines 200-205) and `haul`/`transport_machine` (skill ≥ 0.5 + CDL, lines 206-220); every other operation returns `true` at line 221. It never reads `worker.fatigue`, `worker.skill` for field work, the assigned specialty, or `spendLimitCents`.

**Live-caller chain:** `src/farmbench/engine/systems.ts:154` (`createStandardSystems`) → `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:981` (calls `runScheduler` at 1140) → `#runScheduler:245` auto-dispatch call sites 558, 571, 611, 621, 825, 891, 901; plus `src/farmbench/engine/delegation.ts#delegateWorkOrder:468-472` via `src/farmbench/tools/registry/delegation.ts:261-268`, and `src/farmbench/engine/observe.ts#buildObservation:1532-1534`. The documented floors in `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES:27-32` are consumed only by `#setWorkerSpecialty:388-404` and `#workerSkillFactor:534-545` (settlement pricing) — neither reaches binding.

**`--seed 1` probe:** `probes/out-02-qualification.json`: hired `W-1` with `skill: 0.3`, `certifications: []`; `tillQualifiedDirect: true`; `start_work_order till` → `OK`, `activate_work_order` → `OK`, `tillOrderAfter: { status: 'active', operatorId: 'W-1', machineId: 'utility_tractor_75' }`. `probes/out-01-orientation.json`: the same hand is advertised as qualified for 20 operations including `till`, `plant`, `harvest`. Contrast: spray → `NOT_CERTIFIED`, haul → `INSUFFICIENT_SKILL` (the two ops that do have gates).

**Impact:** `lat.md/scheduler.md#Scheduling loop` ("enforces qualification ... rules") and `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` (published skill floors) are untrue on every live binding path for 20 of 22 operations. A low-skill hand can bind harvest/till, and the agent's `qualifiedOperations` view actively misleads it.

**Fix:** (1) add a `SPECIALTY_FOR_OPERATION` map in `scheduler/index.ts` and require `worker.skill >= WORKER_SPECIALTIES[id].minSkill` (plus assigned specialty where intended) inside `operatorQualifiedForOperation` before line 221; (2) either add authority (`spendLimitCents`/`withinSpendAuthority`) to this gate or document authority as a separate manager gate and expose it in observation (F5); (3) add a seed-1 regression asserting a skill-0.3 hand cannot bind till and that `qualifiedOperations` excludes it.

---

## F2 — High: a fatigued operator already bound to an active order completes the work instead of being paused

**File/symbol:** `src/farmbench/engine/scheduler/index.ts#runScheduler:334-381` — the active-order loop rechecks only `operatorQualifiedForOperation` (line 350) before advancing progress; it never calls `workerAvailable` or reads `worker.fatigue`. Fatigue enters only as a productive-hours multiplier in `#slipForOperator:142-169` (used at line 427), which slows but never stops the order. `src/farmbench/engine/labor.ts#workerAvailable:102-109` encodes `fatigue < 90` but is used only by `#availableOperatorIds:918-928` (new auto-dispatch selection), not by the active recheck.

**Live-caller chain:** `createStandardSystems:154` → `createSchedulerSystem:981` (line 1140) → `runScheduler:245` → active loop 334-499 → `advanceWorkOrder` and, on completion, `applyFieldOperationCompletion` / `applyCropWorkOrderCompletion` at 1192-1271. This is the live settlement path.

**`--seed 1` probe:** `probes/out-03-fatigue.json`: with `W-1` staged at fatigue 95 on an active till order, one `end_phase` tick returned `OK` and `progressBefore: 0 → progressAfter: 100`, `statusAfter: 'complete'`, `operatorFatigueAfter: 95`. In the same probe, a *fresh* `activate_work_order` for the same fatigued hand correctly returned `OPERATOR_EXHAUSTED`, and `workerAvailableAt8h: false` while `operatorQualifiedForTill: true`.

**Impact:** This is the prompt's suspected advisory seam, confirmed in the active path: the fatigue gate changes whether a *new* binding happens but cannot change an *existing* binding. An over-fatigued operator still settles the whole order, and the agent has no tool-level signal that the gate was bypassed.

**Fix:** (1) in the active loop, after line 350, resolve the bound worker and call `workerAvailable(worker, hours)`; if false, `pauseWorkOrder(order, 'operator', 'operator_exhausted', completedClock.day, ...)`, emit a `WORK_ORDER_PAUSED` effect with the reason, and `continue` without advancing; (2) keep `slipForOperator` as a secondary slowdown below the cutoff; (3) add a seed-1 regression that a fatigue-95 bound operator makes zero progress on the next tick.

---

## F3 — Medium: `delegate_work_order` binds an over-fatigued operator to a queued order

**File/symbol:** `src/farmbench/engine/delegation.ts#delegateWorkOrder:438-498`. It checks `canSupervise`, order status, employed worker, foreman allowlist, `withinSpendAuthority` (manager, line 465) and `isQualified` (line 468, which is `operatorQualifiedForOperation` — no fatigue), then sets `operatorId` at line 478. There is no `workerAvailable`/fatigue check.

**Live-caller chain:** `src/farmbench/tools/registry/delegation.ts#delegate_work_order:246-291` (lines 261-268) → `delegateWorkOrder`. The resulting binding is consumed by `runScheduler`'s queued-dispatch loop (`scheduler/index.ts:516-656`), which reassigns the hand at 638-649 when unavailable.

**`--seed 1` probe:** `probes/out-03-fatigue.json` `fatiguedDelegation`: `delegate_work_order` with fatigue-95 `W-1` → `{ ok: true, code: 'OK' }`, `orderAfter: { status: 'queued', operatorId: 'W-1' }`. `probes/out-02-qualification.json` `authority.delegate`: the same call succeeds with no spend seam (`workerSpendLimitCents: null`).

**Impact:** The agent's explicit operator swap is accepted for an exhausted hand. The scheduler later overrides it via `WORK_ORDER_REASSIGNED`, so the tool reports success while the binding intent is silently discarded.

**Fix:** add `if (!workerAvailable(worker, /* shiftHours */ worker.shiftHours)) return { ok: false, code: 'OPERATOR_EXHAUSTED' };` before line 474 in `delegateWorkOrder`; add a seed-1 regression that delegating a fatigue-95 hand returns `OPERATOR_EXHAUSTED`.

---

## F4 — Medium: the owner is reported as qualified for every operation, bypassing certification gates

**File/symbol:** `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation:189-194` returns `!isOwnerUnavailable(...)` for `W-owner` before any cert/skill check. `src/farmbench/tools/registry-work-order-activation.ts:194` ("owner exempt from certs") shares the exemption, but `src/farmbench/engine/observe.ts#buildObservation:1532-1534` publishes the result as `qualifiedOperations`, so an uncertified owner is advertised as qualified for dangerous work.

**Live-caller chain:** `createStandardSystems:154` → `createSchedulerSystem:981` → `runScheduler:245` (lines 558/571/611/621/825/891/901) and `buildObservation:1532-1534`; also `delegateWorkOrder:468-472` (owner cannot be a delegated hand, but the helper's owner branch is the same code).

**`--seed 1` probe:** `probes/out-05-queue.json` `ownerQualification`: `spray: true, haul: true, till: true`. In `liveDispatch`, auto-dispatch bound `W-owner` to the high-priority spray order (`WO-Q-SPRAY` → `active`, `operatorId: 'W-owner'`) even though the only hired hand was uncertified; only after staging an owner injury did `blockedHighPriority` leave that spray order queued.

**Impact:** `lat.md/environmental-systems.md#Worker safety` ("Safety certifications ... gate dangerous work") is only true for hired hands; the agent sees "qualified" for the owner and cannot distinguish a deliberate exemption from a real qualification.

**Fix:** (1) decide the policy explicitly — either require the same certs for the owner in both `operatorQualifiedForOperation` and the activation gate, or (2) return a distinct `OWNER_CERT_EXEMPT` disposition and render it in `qualifiedOperations`/`WorkOrderObservation` rather than a flat `true`; (3) update `lat.md/environmental-systems.md#Worker safety` with the chosen policy and add a seed-1 test pinning it.

---

## F5 — Medium: work-order status does not surface the bound operator's qualification, fatigue or daylight legality

**File/symbol:** `src/farmbench/engine/observe.ts#WorkOrderObservation:384-404` includes `operatorId` but no `operatorQualified`, `operatorFatigue`, `operatorExhausted` or daylight field; `src/farmbench/tools/registry/observe.ts#get_work_orders:368-388` returns raw work orders. The needed primitives exist in `buildObservation` (`readiness.crew` at 1517-1537/2043, `date.daylightHours` at 2126) but are not joined to each binding.

**Live-caller chain:** `invokeTool(session, 'get_work_orders')` → `get_work_orders` (`observe.ts#...:368-388`) → raw `state.workOrders`; `invokeTool(session, 'get_observation')` → `buildObservation:667` → `readiness.crew` (1517) and `resolveDate` (2109). No caller pairs them.

**`--seed 1` probe:** `probes/out-01-orientation.json`: `observationKeys` contains `readiness`, `date`, `workOrders`, but `hiredCrewView` lives under `readiness.crew` and has `qualifiedOperations` computed *without the order* (`observe.ts:1533` omits the `order` arg), while the work-order sample carries only `operatorId`. The agent cannot verify a legal binding from the order view.

**Impact:** The persona's core verification step ("only qualified, rested, daylight operators bind") has no one-call observable proof; the agent must cross-reference three views and still cannot recover the order-specific haul qualification or gate reason.

**Fix:** add `operatorQualified`, `operatorFatigue`, `operatorExhausted`, `fieldHoursAtBinding` and `gateBlockers` to `WorkOrderObservation`, computed by calling `operatorQualifiedForOperation(state, order.operatorId, order.operation, order)` with the actual order; extend `get_work_orders` to emit them; add `withinSpendAuthority` result to `CrewReadinessObservation`.

---

## F6 — Low: daylight is a global capacity throttle with no per-operator binding signal

**File/symbol:** `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity:92-129` computes `fieldHours` as phase-window/daylight overlap (night = 0 without `nightLights`); `src/farmbench/core/calendar.ts#daylightHoursForRunDay:121-132` supplies the solar hours. `operatorQualifiedForOperation` takes no clock/daylight parameter, and `WorkOrderObservation` has no daylight field (F5).

**Live-caller chain:** `createSchedulerSystem:988` → `phaseCapacity` → `dispatchHours` → `runScheduler:1140`; every bound order's `productiveHours` is scaled by `fieldHours` at 421-436. `observe.ts#resolveDate:2126` publishes the global `daylightHours`.

**`--seed 1` probe:** `probes/out-04-daylight.json`: day 1 morning 5.5h / evening 0.5h / night 0h; day 172 evening 1.76h; `operatorQualifiedForTill: true` and `harvestAtNight: true` at a night clock; evening `activate_work_order` → `OK/active`. No night work progressed, so the throttle works — but no operator is ever considered "outside daylight" at binding time.

**Impact:** Light. The implementation is consistent with `lat.md/scheduler.md#Capacity`, but the docs' "honors daylight" is ambiguous for an agent expecting a per-operator eligibility gate, and there is no per-binding daylight evidence (see F5/F8 stage 8).

**Fix:** document the capacity-throttle semantics in `lat.md/scheduler.md#Scheduling loop`; if per-operator gating is required, add `clock`/`fieldHours` to `operatorQualifiedForOperation`; otherwise expose `fieldHoursAtBinding` on the work-order view.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | `operatorQualifiedForOperation` skips skill/specialty/fatigue/authority for 20 ops; skill-0.3 no-cert hand binds till (`scheduler/index.ts:181-222`) |
| F2 | High | Active-order loop never rechecks fatigue; fatigue-95 operator completes an order in one tick (`scheduler/index.ts:334-381`) |
| F3 | Medium | `delegate_work_order` binds an exhausted hand with no fatigue check (`delegation.ts:438-498`) |
| F4 | Medium | Owner reported qualified for spray/haul/till; certification gate bypassed by design (`scheduler/index.ts:189-194`) |
| F5 | Medium | Work-order view omits bound-operator qualification/fatigue/daylight legality (`observe.ts#WorkOrderObservation:384-404`) |
| F6 | Low | Daylight is a capacity throttle only, no per-operator binding signal (`scheduler/capacity.ts#phaseCapacity:92-129`) |

## Confirmed working (no finding)

- Spray certification and haul skill gates fire through `activate_work_order` (`NOT_CERTIFIED`, `INSUFFICIENT_SKILL`) — `probes/out-02-qualification.json`.
- Fresh fatigue binding is blocked (`OPERATOR_EXHAUSTED`) — `probes/out-03-fatigue.json`.
- `selectNextQueuedOrder` uses priority then longest-wait, and a blocked high-priority order does not skip the next eligible one — `probes/out-05-queue.json`.
- `createSchedulerSystem` is wired into the live tick set and a seed-1 year settles 1460 ticks with a completed bound order — `probes/out-06-year.json`, `probes/out-cli-year.txt`.
