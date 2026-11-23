# Findings and fixes — work-order lifecycle (legal transitions / terminal immutability)

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/CLI probe that produced the observed result. Probe outputs are summarized in [README.md](README.md). No Critical finding was confirmed: the illegal-transition faults corrupt attempt diagnostics but do not abort runs or publish false results.

---

## F1 — High: illegal work-order transitions escape as HARNESS_ERROR and record harness faults

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#assertTransition:1281-1287` throws `new TypeError('invalid work order transition: …')`. It is called by `#pauseWorkOrder:540` and `#cancelWorkOrder:585`.

**Live-caller chain:** `src/farmbench/tools/registry/scheduler.ts#pause_work_order:313-319` and `#cancel_work_order:359` call `pauseWorkOrder`/`cancelWorkOrder` with **no try/catch** → `src/farmbench/runner/dispatcher.ts#invokeTool:1319-1323` catch → `src/farmbench/tools/tool-codes.ts#classifyToolError:555-568` (final branch maps any stray `TypeError` to `HARNESS_ERROR`, `harness:true`) → `pushHarnessError` appends a harness fault. Contrast `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder:725-810`, which *does* catch and returns `VALIDATION_ERROR`.

**`--seed 1` probe:** probe2 `cancel_work_order` on an already-`cancelled` order → `{code:"HARNESS_ERROR", data:{message:"invalid work order transition: cancelled -> cancelled", harness:true}}`, `harnessErrors:1`; `pause_work_order` on a fresh `proposed` order → `HARNESS_ERROR "invalid work order transition: proposed -> paused_operator"`, `harnessErrors:2`. probe3 reproduced `pause`/`cancel` on a `complete` order as `HARNESS_ERROR` with `harness:true`. `activate_work_order` on the same `complete` order → clean `VALIDATION_ERROR` with 0 harness errors.

**Impact:** an agent probing the transition graph is scored as if it caused a programming fault. Harness faults flow into attempt manifests (`lat.md/runner-internals.md#Failure evidence`), contradicting `lat.md/error-model.md#Error taxonomy` and confirming the unguarded gate already flagged at `lat.md/testing-readiness.md#Guard coverage`.

**Fix:** add `INVALID_WORK_ORDER_TRANSITION` to `tool-codes.ts#DOMAIN_REJECTION_CODES:424`; wrap both handler bodies in `try/catch` returning that code with the transition message (mirror `activateOperationWorkOrder`), or export a non-throwing `canTransition(order,next)` and pre-check. Add regression tests asserting non-harness code and `harnessErrors.length === 0` for `proposed→paused_operator`, `cancelled→cancelled`, `complete→cancelled`.

---

## F2 — High: a dry fuel tank pauses as `paused_operator`, a non-auto-resumable dead end that cancels a nearly-complete order

**File/symbol:** `src/farmbench/engine/machinery-system.ts:264-270` calls `pauseWorkOrder(order, 'operator', 'machine refuel — tank dry', …)`. `src/farmbench/engine/scheduler/index.ts:858-859` auto-resumes `paused_operator` only when `pausedReason === 'machine breakdown'`; `carry-over.ts#autoResumeDecision` never resumes operator pauses; stale operator pauses are cancelled by `AUTO_CANCEL_PAUSED_DAYS`.

**Live-caller chain:** `machinery-system.ts#createMachinerySystem` per-tick fleet pass → `pauseWorkOrder` → status `paused_operator`; night scheduler auto-resume scan (`scheduler/index.ts:858`) skips it; carry-over stale cancel (`scheduler/index.ts:1035`) → `cancelWorkOrder` → `cancelled`.

**`--seed 1` probe:** probe4 (40-acre `till`, `utility_tractor_75`) — at tick 1 `status:"paused_operator"`, `pausedReason:"machine refuel — tank dry"`, `progressPct:86.3968…`; at tick 88 `status:"cancelled"`; after all 1460 ticks `finalStatus:"cancelled"`, `finalProgress:86.3968…`. Inline single-tick probe confirmed the exact reason string. Contrast probe4b: 40-acre row-crop tractor paused on `'machine breakdown'` auto-resumed and reached `complete` at tick 10; 5-acre orders complete at tick 1.

**Impact:** a routine mechanical event silently kills work at 86% with no enabling-tool hint, so a 365-day season can pass with the agent's main order never settling. Directly undermines "status transitions are legal and lifecycle observable".

**Fix:** classify dry tank as an auto-resumable pause (use `'weather'` kind, or add a `'machine refuel — tank dry'` branch beside the `'machine breakdown'` exception at `scheduler/index.ts:858-859` that refills and resumes). Add a seed-1 regression test that this order reaches `complete` rather than `cancelled`.

---

## F3 — Medium: `reorder_work_order` mutates terminal orders

**File/symbol:** `src/farmbench/tools/registry/scheduler.ts#reorder_work_order:385-420` calls `src/farmbench/engine/scheduler/carry-over.ts#reorderWorkOrder:223-232`, which validates only the priority integer and has no terminal guard.

**Live-caller chain:** public tool `reorder_work_order` → `reorderWorkOrder` → writes `priority` onto the stored order regardless of `status`. `ALLOWED.complete/cancelled/failed = []` (`work-orders.ts:340-342`) is bypassed.

**`--seed 1` probe:** probe3 injected a `complete` `WO-DONE` order and called `reorder_work_order {priority:99}` → `ok:true`, `priorityAfterReorderDone:99` (was 0), status still `complete`.

**Impact:** a "terminal" order remains writable through the public surface; priority feeds resume/queue ordering (`sortWorkOrders`, `selectNextQueuedOrder`), so terminal records can still influence scheduling-adjacent diagnostics.

**Fix:** guard `reorderWorkOrder` (and the handler) with `isTerminalStatus(order.status)` → return `WORK_ORDER_TERMINAL`/`VALIDATION_ERROR`; export `isTerminalStatus` from `work-orders.ts` (stage 2 fix) for reuse. Add a regression test.

---

## F4 — Medium: `completeWorkOrder` is not the settlement path, and settlement failure rewrites `complete` → `failed` by direct spread

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder:1055-1067` only sets `status` and releases bindings. Settlement is `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion:1313`, invoked separately at `src/farmbench/engine/scheduler/index.ts:1239-1270` only when `status==='complete' && effectData!==undefined`. `scheduler/index.ts#failCropSettlement:79-98` writes `status:'failed'` directly onto an already-`complete` order.

**Live-caller chain:** `advanceWorkOrder` (822/911) → `completeWorkOrder`; scheduler tick → `applyCropWorkOrderCompletion` (1253) → on throw (1261) or missing crops (1244) → `failCropSettlement` → direct `status:'failed'` spread, bypassing `assertTransition`.

**`--seed 1` probe:** probe3 `engineLifecycle` showed `doneStatus:'complete'`, `doneProgress:100`, both bindings null, and `completeIdempotent.sameRef:true` — confirming finalization but no settlement inside `completeWorkOrder`. The `complete→failed` rewrite is a code path (throw/missing-catalog branch), not one fired by the seed-1 probe; it is included as a live-caller-chain finding.

**Impact:** the documented guarantee that `completeWorkOrder` closes/settles an order is split across two steps, and the error branch breaks terminal immutability without a legal edge.

**Fix:** document `applyCropWorkOrderCompletion` as the settlement step in `lat.md/scheduler.md#Work orders`, or fold settlement into a single finalizer. Replace the direct spread in `failCropSettlement` with `failWorkOrder`; if `complete→failed` is intended, add that edge to `ALLOWED.complete`; otherwise keep `complete` and record the failure as a notice/flag. Add a test that settlement fires at most once and never retypes a terminal order without an explicit edge.

---

## F5 — Medium: the legal transition vocabulary is not exposed to the agent

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#ALLOWED:324-343` (private) is the authoritative edge set. `src/farmbench/engine/observe.ts#buildObservation` emits a 13-field work-order view with no successor metadata; `get_work_orders` returns full records but no transition info.

**Live-caller chain:** `buildObservation` → `Observation.workOrders` (observation only); `get_work_orders` handler in `observeToolEntries` returns raw records. Neither reads `ALLOWED`.

**`--seed 1` probe:** probe2 `observationWorkOrders[0]` keys = `[id, operation, fieldId, status, progressPct, pausedReason, priority, dueDay, machineId, operatorId, acres, domain, enterpriseId]` — no `allowedOperations`/`nextStatuses`. The proposed-order alert names only `activate_work_order`, although `cancel_work_order` is also legal from `proposed`. Combined with F1, the only way to learn edges is to trigger harness faults.

**Fix:** export `allowedTransitions(order)` / `availableOperations(order)` derived from `ALLOWED`; include them in `get_work_orders` rows and the observation work-order view; add a read-only `get_work_order_transitions` tool; list all legal enabling tools in the proposed-order alert.

---

## F6 — Low: published work-order helpers with no live production caller

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#workOrderCoverageView:978` and `#derivedProgressPct:924` have no callers anywhere in `src/` or `scripts/`. `src/farmbench/engine/operational-rule-helpers.ts#workOrderResumePriority` is re-exported only through `public/engine.ts` / `public/engine-misc.ts` (grep found no invocation); `lat.md/engine-support.md#Timing and task assignment` names it as a resume-policy helper.

**Live-caller chain:** none (barrel re-export only). Contrast `#doneAcresOf` (used at line 990), `#newlyCompletedZones` (scheduler/index.ts:447), and `#autoResumeDecision` (now live at carry-over.ts:393 and scheduler.ts:898/1029).

**`--seed 1` probe:** not a runtime fault; established by exhaustive grep of `src/` and `scripts/` plus the F5 observation gap (these helpers would naturally populate it).

**Fix:** wire `workOrderCoverageView` and `derivedProgressPct` into `get_work_orders` / observation as part of F5, or delete them and their barrel exports; wire `workOrderResumePriority` into the resume ordering or remove it and update `lat.md/engine-support.md`.

---

## F7 — Low: `unload_grain` is an accepted operation with no producer or settlement consumer

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS:24` and `src/farmbench/catalog/equipment.ts:18` (`EQUIPMENT_OPERATIONS`). No tool builder or scheduler/crop settlement branch reads `order.operation === 'unload_grain'`.

**Live-caller chain:** `start_work_order` → `createOperationWorkOrder` membership check (184) accepts it → `createWorkOrder` → scheduler advances it to `complete` with no `effectData` and no consumer.

**`--seed 1` probe:** inline probe `start_work_order {operation:'unload_grain', fieldId:'F-001', acres:5}` → `OK id=WO-001`; grep of `src/` shows the string only in the two declaration sites. An agent can create an order the runtime never settles.

**Fix:** implement an `unload_grain` settlement branch (elevator/haul path with a ledger posting) or remove the value from both lists; add a coverage test that every declared operation has ≥1 producer and ≥1 consumer.

---

## F8 — Low: terminal-status membership duplicated across four modules

**File/symbol:** `work-orders.ts#TERMINAL_ORDER_STATUSES:1133`, `observe.ts#TERMINAL_WORK_ORDER_STATUSES:205`, `phase-advance.ts:32`, `zone-observation.ts:91` each hardcode `complete/cancelled/failed`; the last carries a "keep in sync" comment.

**Live-caller chain:** each set drives terminal filtering / overdue / commit diagnostics independently; all agree today but none derives from `WORK_ORDER_STATUSES`.

**`--seed 1` probe:** grep confirmed identical members in all four modules; no behavioral divergence observed in probe4 (terminal order correctly filtered from observation).

**Fix:** export `TERMINAL_ORDER_STATUSES` and `isTerminalStatus` from `work-orders.ts` and import them in the other three modules, removing the duplicated literals.

---

## F9 — Low (documentation drift): `lat.md/agent-readiness.md` claims `autoResumeDecision` has no caller

**File/symbol:** `lat.md/agent-readiness.md#Strictly crops-only farmer:97` states `autoResumeDecision` is never called by the night scheduler; the current tree has live callers at `carry-over.ts:393`, `scheduler.ts:898`, and `scheduler.ts:1029`.

**Live-caller chain:** `resume_work_order` (scheduler.ts:898, 1029) and the pause forecast helper (carry-over.ts:393) invoke it; probe2's resume path exercised it (`WORK_ORDER_PAUSED` hold decision).

**Impact:** the documentation snapshot misstates implemented state, which can misdirect future audits of this same lens. (Per operator instruction, `lat.md/` was not modified by this research-only run.)

**Fix:** update the anchor to record that `autoResumeDecision` is now live via `resume_work_order`, and keep the "operator pauses never auto-resume" nuance separate from the "has no caller" claim.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | `pause`/`cancel` let `assertTransition`'s `TypeError` escape → `HARNESS_ERROR` (`harness:true`), recording harness faults on seed-1 probes |
| F2 | High | Dry-tank pause is `paused_operator` (never auto-resumed); 40-acre order dies at 86% and is cancelled by tick 88 |
| F3 | Medium | `reorder_work_order` mutates a `complete` order (priority 0→99) |
| F4 | Medium | `completeWorkOrder` is finalization, not settlement; `failCropSettlement` rewrites `complete`→`failed` by direct spread |
| F5 | Medium | Legal transition graph (`ALLOWED`) is private; agent sees status but no available operations |
| F6 | Low | `workOrderCoverageView`, `derivedProgressPct`, `workOrderResumePriority` have no live caller |
| F7 | Low | `unload_grain` accepted by tools but has no producer/consumer |
| F8 | Low | Terminal-status set duplicated in four modules (drift risk) |
| F9 | Low | `lat.md/agent-readiness.md` stale: `autoResumeDecision` is now live |
