# Emergency preemption and loose-animal response

Status: proposed, not implemented. This document explains the ideas behind the
emergency-preemption work so the design survives independent of any one
implementation attempt.

## Problem

The farm is a physical system with finite hands. An agent can already create,
activate, pause, resume and reprioritise work orders, and the scheduler
preempts lower-priority active orders during a tick. But when something urgent
happens - sheep out on the road, a fire, a burst pipe - the agent has no single
action that says "stop what you are doing and come help". It must discover the
slow path (pause, cancel, reorder, resume) across several rounds, and even then
the paused order keeps the worker bound until it is resumed or cancelled.

Loose livestock are also not represented: an `animal_escape` incident can be
opened by hand, but no herd is actually loose, no fence is actually broken, and
the playbook's `recover` action does not return any animals.

## What exists today

Work orders:
- Activation binds one machine and one operator; saturation queues the order
  (`queuedReason: 'phase_capacity'`), it is not rejected
  (`tools/registry-work-order-activation.ts:1013-1080`).
- `pause_work_order` keeps both the machine and the operator bound
  (`engine/scheduler/work-orders.ts:799-822`); `cancel_work_order` releases both
  (`:853-862`); `resume_work_order` re-validates and can rebind a different
  operator (`tools/registry/scheduler.ts:1311-1474`); `reorder_work_order` sets
  priority (`:548-611`).
- During a tick the scheduler may preempt a lower-priority active order that
  holds a needed machine or operator (`engine/scheduler/index.ts:1291-1352`,
  `engine/scheduler/work-orders.ts:1594-1646`). An agent activation never
  displaces an active order; it gets `MACHINE_BUSY`/`OPERATOR_BUSY` or queues.
- `delegate_work_order` only accepts queued or proposed orders
  (`engine/delegation.ts:686-707`). The scheduler's own message suggests
  `reassign_work_order`, but no such tool is registered
  (`engine/scheduler/index.ts:927`).
- Chore tasks from `assign_task` have no cancel or reassign follow-up;
  `refuse_task`/`reinstruct_task` are worker-side.

Emergencies:
- `open_incident`, `respond_to_incident`, `get_incident_status`
  (`tools/registry/emergency-response.ts:23-100`). Playbooks cover barn fire,
  flood, animal escape and others (`engine/emergency-response.ts:40-142`).
- Event-to-incident handoff maps flood, fire, hail, wind, replant squeeze and
  power outage - but not `animal_escape` (`engine/events.ts:1103-1130`).
- The `animal_escape` playbook has `check_fence` and `recover` actions, but
  `applyPlaybookAssetEffect` has no animal-escape branch, so no herd is
  recovered and no fence is repaired (`engine/emergency-response.ts:188-280`).
- Open incidents feed a trespass complaint signal
  (`engine/community.ts:1096`); unmitigated losses post at Night
  (`engine/emergency-response.ts:619`).
- Paddock fence state exists (`engine/housing.ts:691`), `move_herd` refuses when
  it is down, but nothing in `src/` sets it and it is not connected to the
  infrastructure `fence` asset (`engine/infrastructure-assets.ts:166`).
- Multi-day sleep wakes only for critical zone/pen alerts, an active
  withdrawal, or bankruptcy (`runner/phase-advance.ts:294-382`); incidents do
  not wake it.
- Night emergencies have a funded reserve path: `set_labour_reserve` and
  `resolve_night_emergency` for `night_calving`, `burst_pipe` and
  `cooler_failure` (`tools/registry/labor.ts:1537`, `:1604`).

## Proposed direction

These tools do not change the physical budget. They let the agent reallocate the
hands and machines the farm already has, and make emergencies real.

### 1. `reassign_work_order`

`reassign_work_order({ workOrderId, operatorId?, machineId? })`.

Semantics: one atomic operation - validate the new operator/machine (same gates
as activation), pause the order, rebind, resume. Unlike ordinary batches this
call must be all-or-nothing internally: if the new binding is invalid, the
original assignment is restored and the call reports why. Returns the previous
and new binding so the agent can see what moved.

### 2. `recall_worker` and `cancel_task`

- `recall_worker({ workerId, reason? })` pulls a hand off an active order or
  chore. The order becomes `paused_operator` (or `queued` if the machine is
  released too) with a recorded reason, and the worker returns to the pool. This
  is the "stop plowing, the sheep are loose" action.
- `cancel_task({ taskId })` removes an assigned chore ticket.

### 3. Priority at creation and `emergency_preempt`

- Accept a priority argument when work orders are created (crop tools and
  `start_work_order`), so an urgent order never has to be reordered after the
  fact.
- `emergency_preempt({ reason, keepWorkOrderIds? })` pauses every non-critical
  active order and frees its crew for the current incident. It should be
  explicit rather than automatic so it is visible in the transcript.

### 4. Loose-animal state

- Add a loose/contained state to a herd (or a herd-level incident link) that a
  fence breach or an escape event sets.
- A fence breach auto-opens an `animal_escape` incident linked to the herd and
  the paddock, instead of requiring the agent to notice and file it.
- `contain_herd({ herdId })` and `recover_herd({ herdId })` actually return
  stock: containment stops further loss, recovery moves the herd back and
  repairs the fence. Daily losses continue until contained.
- Connect paddock fence state to the infrastructure fence asset so one repair
  path exists.
- Wake multi-day sleep when an incident opens.

## Acceptance ideas

- A batch that reassigns the only operator from order A to order B leaves A
  paused with its machine bound (or queued) and B active with the operator, and
  the envelope records the swap.
- A mixed batch where one call is rejected still keeps the other calls'
  effects (batches are independent by default).
- An escape event opens an incident, sets the herd loose, posts daily losses,
  and stops them after `contain_herd`; `recover_herd` returns the herd and
  repairs the fence.
- Sleep with `wake_in_days` wakes early when an incident opens.
- Emergency preemption pauses only non-critical orders and the phase-closed
  envelope lists what was paused.

## Open questions

1. Does recall release the machine, or keep it reserved? Pausing today keeps
   both bound; a recall probably wants the worker free but the machine parked.
2. Should `emergency_preempt` be automatic on incident open, or only explicit?
3. How deep should loose-animal modelling go - herd-level status (simple) or
   individual animals (realistic, expensive)?
4. Should reassignment be available during the Night (non-interactive phase)?
