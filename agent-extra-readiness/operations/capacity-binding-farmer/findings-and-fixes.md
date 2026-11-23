# Findings and fixes — capacity-binding farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe (outputs summarized in [README.md](README.md), artifacts in [probes/](probes/)). No live model provider was invoked and no source file was modified.

---

## F1 — High: a QUEUED planting order spends seed at creation before any slot exists, and cancellation never refunds it

**File/symbol:** `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder:758-766` — after `maybeActivateCropWorkOrder` returns, the early-return guard is `if (seedCostCents === 0 || (result.code !== 'OK' && result.code !== 'QUEUED')) return result;`. Because `QUEUED` is explicitly admitted, execution falls into the seed-consumption block at lines 780–843 (inventory draw-down) / 826–843 (provisional seed/cash posting). The zoned builder has the same hole at lines 1061–1085.

**Live-caller chain:** `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries:149` (`plant_field`) → `createPlantingWorkOrder:64` → `#maybeActivateCropWorkOrder` (`registry-work-orders.ts:1463-1543`, called with `requireRunnable:true` at `registry-work-order-planting.ts:758-760`) → activation returns `QUEUED` (`registry-work-orders.ts:1534-1542` / `registry-work-order-zones.ts:344-355`) → seed charged at `registry-work-order-planting.ts:780-843`. Note `activateOperationWorkOrder` itself returns code `OK` with a queued order when capacity is full (`registry-work-order-activation.ts:711-723`), which *also* falls into the charge path.

**`--seed 1` probe:** `probes/out-binding.json` — first order `OK`→`active`, seed `400000→240000`; second order `code:'QUEUED'`, `workOrderStatus:'queued'`, `pausedReason:'phase_capacity'`, `machineId:null`, `operatorId:null`, yet seed `240000→80000` (−160000). `probes/out-seed-postings.json` shows two identical `Crop seed use corn` postings (144000c each): one for the active order and one for the slotless queued order. `probes/out-provisional-cancel.json` shows the queued order debits 48334c cash (no seed inventory) and `cancel_work_order` refunds **0** (`refundedCents:0`, status `cancelled`).

**Impact:** "Work-order creation is seed-neutral; seed is charged when a slot binds" (`lat.md/tool-domains.md#Work-order tools:29`, `lat.md/scheduler.md#Crew capacity caveat:67`) is false on every queued path. A capacity-constrained agent pays for work that has no machine/operator yet, and a cancelled order permanently loses its seed. This is the audit's central suspected seam, confirmed.

**Fix:** (1) At `registry-work-order-planting.ts:761-766` (and 1064), return `result` whenever the persisted order is not bound — test `result.data.workOrderStatus` ∈ {`active`,`reserved`} by reading the order from `result.state.workOrders`, instead of admitting `QUEUED`. (2) Move seed consumption to the actual binding event — the scheduler promotion at `src/farmbench/engine/scheduler/index.ts:650-651` (or a completion hook in `engine/crop-completion.ts#applyCropWorkOrderCompletion`) — guarded once per `workOrderId` so the charge is exactly-once at binding. (3) Reverse the seed inventory/ledger posting on `cancel_work_order` of an unbound order, or expose a `refund_seed` tool. (4) Add a regression test asserting `plant_field` → `QUEUED` leaves inventory/cash unchanged.

---

## F2 — Medium: `plant_field`'s published description tells the agent the opposite of what the code does

**File/symbol:** `src/farmbench/tools/registry/field-work.ts:154` — description: "Pass both `machine_id` and `operator` to activate it; without both it stays proposed and the scheduler never runs it. Hiring crew does not remove the operator requirement."

**Live-caller chain:** `field-work.ts#fieldWorkToolEntries:149` is assembled into `src/farmbench/tools/registry.ts#TOOL_REGISTRY` and projected to providers via `exportToolSchemas`/`providerVisibleTools`; its handler calls `createPlantingWorkOrder` (`registry-work-order-planting.ts:64`) → `maybeActivateCropWorkOrder(..., {requireRunnable:true})` (`registry-work-order-planting.ts:758`) → `bindRunnableCropWorkOrder` (`registry-work-order-zones.ts:269`) which auto-binds a free machine/operator or queues. There is no "stays proposed" path when `requireRunnable` is true.

**`--seed 1` probe:** `probes/out-noargs.json` — `plant_field` with **no** `machine_id` and no `operator` returned `code:'OK'`, `workOrderStatus:'active'`, `machineId:'chisel_plow_12ft'`, `operatorId:'W-owner'`, `seedCostCents:48334`, one seed posting. `probes/out-orientation.json` captured the description text and confirmed the tool is provider-visible.

**Impact:** An agent reasoning from the tool schema will either send unnecessary arguments or expect a proposal that never runs; both mis-predict capacity binding and seed timing. The documentation (`lat.md/tool-domains.md#Work-order tools`) agrees with the code, so the tool string is the lone stale surface.

**Fix:** Rewrite `field-work.ts:154` to state that omitting `machine_id`/`operator` triggers automatic binding of a free machine/operator or queueing for the next free slot (never a charged proposal), name the `activate_work_order` rebind path, and state when seed is charged (after F1's fix, at binding).

---

## F3 — Medium: auto-binding and scheduler promotion bind a machine that cannot perform the operation

**File/symbol:** `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder:286-295,324-340` iterates `machineIds` sorted by id and picks the first free candidate with no capability filter; `src/farmbench/engine/scheduler/index.ts:505-510,547-549` does the same (`machineIds.find(candidate => !usedMachineIds.has(candidate))`) on promotion. By contrast `src/farmbench/tools/registry-work-order-activation.ts:561-601` checks catalog capabilities only for `spray`/`harvest` and otherwise allows any "tractor+implement chain".

**Live-caller chain:** `registry-work-order-planting.ts:758` → `registry-work-orders.ts#maybeActivateCropWorkOrder:1484,1493` → `registry-work-order-zones.ts#bindRunnableCropWorkOrder:326` → `activateOperationWorkOrder`; and on the queue path `engine/scheduler/index.ts#runScheduler:516-651` promotes queued orders to a free machine. Catalog `equipment.json` defines `chisel_plow_12ft.capabilities = ['till']` and `planter_8row.capabilities = ['plant']`.

**`--seed 1` probe:** `probes/out-noargs.json` — a `plant` order auto-bound to `chisel_plow_12ft` (tillage implement). `probes/out-settlement.json` — `firstPromotion.machineId:'chisel_plow_12ft'` for a queued `plant` order that the agent had created with `machine_id:'planter_8row'`.

**Impact:** "Binds a runnable machine/operator" (`lat.md/scheduler.md#Crew capacity caveat:67`) is satisfied only by slot availability, not by capability, so a reported machine slot is not a usable planting slot (Stage 2), and the agent's slot choice is lost on queue.

**Fix:** Filter candidate machines in both `bindRunnableCropWorkOrder` and `runScheduler` auto-dispatch to those whose catalog `capabilities` include `order.operation` (or a tractor power unit with a capable implement in the fleet), using the catalog already threaded into the activation context; preserve the requested `machine_id` across `queueWorkOrder` and prefer it on promotion.

---

## F4 — Medium: round-limit phase closure promotes a just-queued order inside the tool call while the envelope still reports it as queued

**File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeTool:811-822` calls `#closePhaseAtRoundLimit:643-702` *after* `invokeToolInternal` has built the envelope; `closePhaseAtRoundLimit` calls `advanceInteractivePhase` (line 665), which runs a scheduler tick that can promote queued orders (`engine/scheduler/index.ts:516-656`). `#envelopeAfterBudgetClosure:705-717` rebuilds the envelope with `envelope(session, result.ok, result.code, result.data)` — `result.data` is the **pre-tick** payload, while `stateHash` is recomputed from the **post-tick** state.

**Live-caller chain:** `invokeTool` → `invokeToolInternal` → handler (`plant_field` → `createPlantingWorkOrder` → `maybeActivateCropWorkOrder` sets `workOrderStatus:'queued'`) → `closePhaseAtRoundLimit` → `advanceInteractivePhase` → `endPhase` → `runTick` → `createSchedulerSystem` → `runScheduler` promotion. Trigger is easy because `get_action_capacity` is not `readOnly` (F5) and consumes a round.

**`--seed 1` probe:** `probes/out-round-limit.ts` — after five morning rounds the envelope reports `code:'QUEUED'`, `status:'queued'`, `dataWorkOrderStatus:'queued'`, `dataQueuedReason:'MACHINE_BUSY'`, `phaseClosed:{reason:'round_budget_exhausted',nextPhase:'afternoon'}`, `stateHash:'e7e281d1…'`; the committed WO-002 is `status:'active'`, `machineId:'chisel_plow_12ft'`, `operatorId:'W-1'`, clock `afternoon, ticks:1`. `stateHashMatches:true` — the hash is fresh but the lifecycle data is stale.

**Impact:** The agent is told the order is queued (no slot) when it is already bound and running; `workOrderStatus`/`queuedReason` in the transcript contradict the committed state at the same hash. This breaks the audit's "observable and correct" requirement and can induce redundant `activate_work_order` calls.

**Fix:** In `runner/dispatcher.ts:814`, after `closePhaseAtRoundLimit`, re-read every `workOrderId` present in `result.data` from the post-closure state and overwrite `workOrderStatus`/`queuedReason` before calling `envelopeAfterBudgetClosure`; or defer the round-limit transition to the start of the next tool call so the envelope describes only the state the handler committed.

---

## F5 — Low: `get_action_capacity` is not read-only, so an orientation read consumes a phase round

**File/symbol:** `src/farmbench/tools/registry/scheduler.ts:146-155` — the `get_action_capacity` tool definition has no `readOnly: true` (contrast read tools in `registry/observe.ts`/`registry/observability.ts`). It is nevertheless provider-visible and described as a capacity "snapshot".

**Live-caller chain:** `registry.ts#TOOL_REGISTRY` → `providerVisibleTools` → agent `invokeTool` → `invokeToolCore:1431` calls `chargeSessionRound` for any non-`end_phase` tool, so a capacity read advances the round counter and can trigger F4's closure path.

**`--seed 1` probe:** `probes/out-round-limit.ts` deliberately calls `get_action_capacity` before the two plantings; that read is the fifth morning round, which is why the second planting hits the round limit and exhibits F4. Without that read (`probes/out-binding.ts`), the same second planting returns `QUEUED` with a consistent queued state.

**Impact:** A read-only orientation step silently spends interaction budget and changes observable side effects — surprising for an agent that expects `get_*` reads to be free.

**Fix:** Add `readOnly: true` to the `get_action_capacity` definition (and audit other `get_*` capacity/scheduler reads), so it does not charge a round or enter the phase-closure path.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | `createPlantingWorkOrder:763` charges seed for a `QUEUED`, slotless order; cancellation refunds 0 |
| F2 | Medium | `plant_field`'s description claims no-args leaves an unrunnable proposal; code auto-binds/queues and charges |
| F3 | Medium | Auto-bind and promotion pick the first free machine regardless of capability (`chisel_plow_12ft` bound to `plant`) |
| F4 | Medium | Round-limit closure promotes a queued order in-call; envelope keeps `workOrderStatus:'queued'` with a fresh `stateHash` |
| F5 | Low | `get_action_capacity` is not `readOnly`; an orientation read consumes a round and triggers F4 |

No Critical finding: the scheduler's slot enforcement, promotion, settlement, and determinism all work through the public surface on `--seed 1`; the defects are in seed-charge timing, agent-facing strings/status, and capability selection, not a dead or non-functional capacity system.
