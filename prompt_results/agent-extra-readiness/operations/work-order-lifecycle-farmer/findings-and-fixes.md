# Findings and fixes — work-order lifecycle (re-run)

**Verdict: READY-WITH-GAPS.** The legal-edge table is authoritative and terminal orders cannot be rebound to a new field or operation, but the public activation alias set is inconsistent, terminal membership is copied across the codebase, illegal transitions carry a misleading domain code, and several specialist writers set terminal status without the guarded settlement path.

Every finding below cites a file/symbol pair with its live-caller chain or a committed artifact. **No tests and no fixed-seed dispatcher probe were run** at the operator's instruction; runtime behaviour was not re-probed.

## Severity summary

| ID | Severity | Finding |
|---|---|---|
| F1 | **Medium** | `activate_work_order` drops the advertised `workOrderId` alias → `UNKNOWN_ID` on legal activate/resume |
| F2 | **Medium** | Terminal-status set duplicated in 11 places / 9 files; owner not authoritative for terminal classification |
| F3 | **Medium** | Illegal transitions reachable via pause/cancel report `LIMIT_REACHED`, not a transition-specific domain code |
| F4 | Low | Neighbouring lifecycle guards still throw `TypeError` → latent `HARNESS_ERROR` classification |
| F5 | Low | `store_grain`/`draw_grain` published in `WORK_ORDER_OPERATIONS` with no creator path |
| F6 | Low | Four specialist families write `status:'complete'` directly, bypassing `completeWorkOrder`/settlement |
| F7 | Low | Two documented helpers have no live caller (`customHireWindowCostCents`, `workOrderResumePriority`) |
| F8 | Low | Observation exposes status/operation but no legal-transition readout; terminal orders filtered |
| F9 | Low | No fixed-seed lifecycle-transition evidence (runtime not re-probed this run) |

---

## F1 [Medium] Activation rejects the advertised `workOrderId` alias

- **Where:** `src/farmbench/tools/registry/scheduler.ts#activate_work_order` wrapper (:396–401) reads `workOrderId`/`work_order_id`/`id`/`orderId`; it calls `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` (:442) with unmodified args. That helper's id lookup (:159) reads only `id`, `orderId`, `order_id` and returns `UNKNOWN_ID` at :162–163. `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` (:278) normalises `work_order_id → workOrderId`, not to `orderId`.
- **Live-caller chain:** provider/agent call `activate_work_order({workOrderId})` → wrapper finds a paused order → `activateOperationWorkOrder` sees `id === ''` → `UNKNOWN_ID`. `get_work_order_resume`'s description (registry/scheduler.ts:1182) tells the agent to "Pass workOrderId". Committed artifact `src/farmbench/tools/input-schema-fallbacks.json`: `activate_work_order` has **no** `workOrderId` key while `pause_work_order`, `cancel_work_order`, `reorder_work_order` and `verify_field` do.
- **Why:** a legal activation/resume edge is unreachable through the alias the neighbouring tools and the resume helper advertise, so the lifecycle stalls at an `UNKNOWN_ID` dead end.
- **Fix:** in `activateOperationWorkOrder` (:159) use `stringArgAny(input, 'id', 'orderId', 'order_id', 'workOrderId')`; add `workOrderId` to `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:1199`) and to the `activate_work_order` entry of `TOOL_ARG_KEYS_BY_NAME`, then regenerate `input-schema-fallbacks.json`. Add a contract check that all work-order lifecycle tools share `WORK_ORDER_ID_PROPERTIES` (registry/scheduler.ts:121).
- **Evidence:** source-verified + committed-artifact. No runtime probe.

## F2 [Medium] Terminal-status set duplicated outside its owner

- **Where:** owner edge table `src/farmbench/engine/scheduler/work-orders.ts#ALLOWED` (:562–581) and module-private `TERMINAL_ORDER_STATUSES` (:1605). Copies: `observe-views.ts:35` (`TERMINAL_WORK_ORDER_STATUSES`, used :4821), `runner/phase-advance.ts:32` (used :102), and inline `['complete','cancelled','failed']` arrays in `agronomy-field-weather.ts:171`, `animal-enterprises.ts:354`, `registry/infrastructure.ts:1094`, `registry-work-order-harvest.ts:372,765`, `registry-work-order-planting.ts:937,1990`, `work-order-planning.ts:315`. `carry-over.ts#isPaused` (:318–323) similarly re-enumerates the paused family.
- **Why:** adding a terminal status to `WORK_ORDER_STATUSES`/`ALLOWED` silently leaves 11 consumers stale; the advertised constant is not authoritative for the "is terminal?" decision that drives observation filtering, night carry-over and completion checks.
- **Fix:** export `isTerminalWorkOrderStatus(status)` derived from `ALLOWED[status].length === 0` and `isPausedWorkOrderStatus(status)` from the `paused_` members of `WORK_ORDER_STATUSES`; replace every Set/inline array and `isPaused` body with those helpers; add a source check forbidding new literal copies outside `work-orders.ts`.
- **Evidence:** source-verified (file/line table in stage document 02). No runtime probe.

## F3 [Medium] Illegal transitions report `LIMIT_REACHED`

- **Where:** `work-orders.ts#assertTransition` (:1825–1831) throws `FarmBenchError('LIMIT_REACHED', …)`; `core/errors.ts:82` defines that message as "A configured action limit has been reached.".
- **Live-caller chain:** `pause_work_order` (`registry/scheduler.ts:487` → `pauseWorkOrder` → `assertTransition` :824) on a non-active order; `cancel_work_order` (`registry/scheduler.ts:533` → `cancelWorkOrder` → `assertTransition` :869) on a terminal order. Dispatcher (`dispatcher.ts:1555–1574`) + `tool-codes.ts#classifyToolError` (:1025) keep the code with `harness: false` — a **clean domain error**, but semantically wrong. An agent may retry with different resources/priority instead of correcting the verb.
- **Fix:** add `INVALID_WORK_ORDER_TRANSITION` to `core/errors.ts#ERROR_CODES`/`ERROR_MESSAGES` and register it in `tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` / `DOMAIN_REJECTION_CODES`; throw it (or `VALIDATION_ERROR`) from `assertTransition`.
- **Evidence:** source-verified. No runtime probe.

## F4 [Low] Lifecycle guards still throw `TypeError` (latent harness faults)

- **Where:** `completeWorkOrder` (:1531), `resumeWorkOrder` (:847, :850), `advanceWorkOrder` (:1160), `activateWorkOrder` (:755, :759), `commitZone` (:1385). `tool-codes.ts#classifyToolError:1030` maps any unexpected throw to `HARNESS_ERROR` with `harness: true`; `dispatcher.ts:1559–1561` records it as a harness error that fails the attempt.
- **Reachability note:** current public paths shield these (`isPaused` at `registry/scheduler.ts:1338`; bound-machine check at :1422–1429; `try/catch` at `registry-work-order-activation.ts:1162–1170`; fresh full-progress orders in the verify path at :846–900; `advanceWorkOrder`/`commitZone` called only from engine ticks). The prompt's suspected "illegal call escapes as harness fault" is therefore **not reproduced via the current tool surface** — this is a latent defect for future callers, not an observed one.
- **Fix:** convert all five guards to `FarmBenchError` with the new transition code from F3 (or `VALIDATION_ERROR`), matching `lat.md/error-model.md`'s throw-kind convention.
- **Evidence:** source-verified. No runtime probe.

## F5 [Low] Reserved storage operations in the published vocabulary

- **Where:** `work-orders.ts#WORK_ORDER_OPERATIONS` (:96–100) includes `store_grain`/`draw_grain` with a "Reserved for a future queue-backed path" comment. `src/farmbench/tools/registry/storage.ts#STORAGE_WORK_ORDER_OPERATIONS` (:118–142) states no work order is minted and capacity failures return an enabling tool (`build_structure`), `queued: false`. No creator call site exists.
- **Why:** the published operation list promises operations the runtime cannot create.
- **Fix:** remove them until implemented, or move to a `RESERVED_WORK_ORDER_OPERATIONS` subset labelled `reserved` in the observation; add a check that every published operation has a creator call site.
- **Evidence:** source-verified. No runtime probe.

## F6 [Low] `completeWorkOrder` is not the only terminal-status writer

- **Where / live callers:**
  - `src/farmbench/engine/animal-enterprises.ts:1359–1361` (fish harvest; active-status guard at :1320, bindings left set).
  - `src/farmbench/tools/registry-work-orders.ts:2577–2583` (winterise irrigation).
  - `src/farmbench/tools/registry/infrastructure.ts:1101–1110` (tile repair; inline terminal filter at :1094).
  - `src/farmbench/tools/registry/machinery/hire-contractor.ts:973,1150,1197,1242` (synthetic `WO-CONTRACTOR-*` rows).
  
  All write `status:'complete'` directly; none call `assertTransition`, `withReleasedBindings`, `lastMachineId` or `recordCompletedWorkOrder` (the only live settlement caller is `scheduler/index.ts:2540`).
- **Why:** "single settlement path" holds only for scheduler-driven orders; immutability depends on per-writer ad-hoc guards rather than the owner table.
- **Fix:** route these through `completeWorkOrder` or a shared `finalizeWorkOrder` wrapper; mint synthetic contractor rows through a helper that derives the terminal status from `ALLOWED`; stamp `settledTick`/`settlementId` and call `recordCompletedWorkOrder` where a log entry is meaningful.
- **Evidence:** source-verified. No runtime probe.

## F7 [Low] Documented helpers with no live caller

- **Where:** `src/farmbench/engine/scheduler/work-orders.ts#customHireWindowCostCents` (:1860–1900), named in `lat.md/scheduler.md:15`, has **no caller anywhere in `src/farmbench`** (grep: definition only). `src/farmbench/engine/operational-rule-helpers.ts#workOrderResumePriority` (:8), named in `lat.md/engine-support.md`, is referenced only by test files and public re-exports (`public/engine.ts:918`, `public/engine-misc.ts:108`) — no runtime call site.
- **Why:** the prompt's rule — a published helper with no caller is a defect — applies directly; docs advertise pricing/resume policy that the engine never executes.
- **Fix:** wire `customHireWindowCostCents` into the custom-hire booking tool (replacing any duplicated quote math), and use `workOrderResumePriority` in `carry-over.ts#sortPausedOrdersForResume` (:494) instead of a local max; otherwise remove both from the docs/public barrels.
- **Evidence:** source-verified (grep over `src/`, `tests/`, `scripts/`). No runtime probe.

## F8 [Low] Orientation lacks a legal-transition readout

- **Where:** `WorkOrderObservation` (`observe.ts:1949–2002`) publishes `status`/`operation`/gates but no `legalTransitions`/`availableOperations` (grep: no such symbol in `src/farmbench`). `observe-views.ts:4820–4821` filters terminal orders from the main view; `get_work_orders` (`registry/observe.ts:450`) is the only full-history read.
- **Why:** an agent cannot see which verb is legal next from its own observation, and cannot confirm completion without an extra tool call. `lat.md/scheduler.md` does not publish the status list or edge table either.
- **Fix:** export a read-only transition accessor from `work-orders.ts#ALLOWED` and add `legalTransitions` to `WorkOrderObservation`; add a bounded `recentlyCompleted` slice or stop filtering terminal orders.
- **Evidence:** source-verified. No runtime probe.

## F9 [Low] No fixed-seed lifecycle evidence artifact

- **Where:** `docs/reference/scripted-year-baseline.json` records 365-day runs for three seeds (outcomes, NAVs, profit, hashes) but no work-order transition sequence or terminal/rebind probe; `scripts/check-reference-year.ts` recomputes those values. `lat.md/validity-evidence.md` documents nightly harness and counterfactuals but no lifecycle lens. Runtime was **not re-probed** this run per operator instruction.
- **Why:** a cosmetic completion (status flip without settlement) or a rebind bug would not be detected by committed evidence.
- **Fix:** add a separate `--seed 1` scripted lifecycle probe (create → activate → advance → complete → illegal cancel/pause/resume/delegate assertions on the terminal order) and commit its transcript digest; extend `assertWorkOrders` to require released bindings / `settledTick` on terminal orders.
- **Evidence:** committed-artifact + source-verified. No runtime probe.

## Verified working (no change needed)

- **source-verified:** `WORK_ORDER_STATUSES` (10) and `WORK_ORDER_OPERATIONS` (25) are the closed vocabularies validated by `invariants.ts#assertWorkOrders:904–910` at night close and on snapshot reads.
- **source-verified:** `ALLOWED` (`work-orders.ts:562–581`) is the single edge table; terminal rows are empty; `assertTransition` is called by all seven status helpers.
- **source-verified:** no tool mutates a work order's `fieldId` or `operation`; `delegateWorkOrder` (`delegation.ts:823–842`) refuses non-queued/non-proposed orders; `reorder_work_order` changes priority only.
- **source-verified:** `completeWorkOrder` is idempotent, releases bindings and stamps `lastMachineId`; `recordCompletedWorkOrder` (`operations-log.ts:159–164`) dedupes by `workOrderId`, correcting the prior audit's F5.
- **source-verified:** settlement faults on terminal orders are stored as `settlementFailedReason` + one deduplicated notice instead of an illegal `complete → failed` transition (`scheduler/index.ts:143–175`).
- **source-verified:** `classifyToolError` keeps `FarmBenchError` codes with `harness: false` and only maps unexpected throws to `HARNESS_ERROR` (`tool-codes.ts:1017–1030`).

## Resolved / changed since prior audit

The prior report in this folder was treated only as a historical lead. Comparing its five findings to current source:

- **Prior F5 (settlement not once-only) — RESOLVED.** `operations-log.ts#recordCompletedWorkOrder:159–164` dedupes by `workOrderId`, and `lat.md/finance-night.md:55` documents the once-only binding. Replaced by the narrower F6 (non-scheduler writers bypass the path).
- **Prior F1 (illegal lifecycle calls escape as `HARNESS_ERROR`) — NOT REPRODUCED on the current public tool surface.** The reachable illegal pause/cancel path goes through `assertTransition`'s `FarmBenchError` → `classifyToolError:1025` → clean domain rejection (`harness: false`); the cited `TypeError` guards are shielded by tool pre-checks or `try/catch`. Downgraded to latent F4, with the genuinely wrong code tracked as F3.
- **Prior F2 (terminal set duplicated in two modules) — STILL PRESENT AND BROADER.** Now 11 copies across 9 files (stage 2 table) plus paused-status re-enumeration in `carry-over.ts#isPaused`.
- **Prior F3 (`assertTransition` reports `LIMIT_REACHED`) — STILL PRESENT** (`work-orders.ts:1827–1830`), now with a named live caller chain (`pause_work_order`, `cancel_work_order`).
- **Prior F4 (reserved `store_grain`/`draw_grain`) — STILL PRESENT** (`work-orders.ts:99–100`, `registry/storage.ts:118–142`).

New findings introduced by this re-run: F1 (activation alias), F6 (direct terminal writers), F7 (uncalled documented helpers), F8 (transition readout), F9 (evidence gap).
