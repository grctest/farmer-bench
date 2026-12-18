# Stage 9 — Foreman duties and interactions with crops, herds, machines and stakeholders

**Gates assessed:** Executed, Effective, Observable. **Result: Pass with caveat (F-M2, F-M4).** Evidence class: **source-verified**.

## Evidence matrix

| Check | Evidence (file:symbol) | Class |
|---|---|---|
| Water rounds reach land/water | `TASK_KIND_SPECS.water_round`/`water_rounds` :79-84, :152-157; `planChore` books hours; Night water ops pass `advanceWaterOpsNight` (`labor-system.ts:546`) | source-verified |
| Feeding_assist/forage_cut_check reach livestock | `TASK_KIND_SPECS.feeding_assist` :103-108 (stockperson requirement enforced `planChore:970-984`); `advanceForageNight` :536, herd work passes :547-549 | source-verified |
| Parts_run/ditch_mowing reach machines/facilities | `TASK_KIND_SPECS.parts_run` :91-96, `ditch_mowing` :134-139; shop/facility state consumed by `shop.ts`, specialty gate caveat F-M4 | source-verified |
| Records_filing reaches records | `TASK_KIND_SPECS.records_filing` :85-90; chore ticket persisted in `taskAssignments` and folded into performance (`advanceWorkerPerformanceNight`) | source-verified |
| Blocked spray/harvest do not reach engines through the foreman | `FOREMAN_BLOCKED_OPERATIONS` enforced at `delegateWorkOrder:859` and `operatorQualifiedForOperation:303` | source-verified |
| Observation discloses why spray/harvest cannot be delegated | `foremanAllowlist`, `foremanBlockedOperations`, `taskKindMinSkill` (`observe-views.ts:4884-4891`); `crew:foreman_blocked_order` alert :5007-5033 | source-verified |
| Review backlog disclosure | `reviewBacklog` (`observe.ts:4642-4649`), `delegationPolicyObservations` :4635-4637 | source-verified |

## Complete trace

- **Public tool/action + schema:** `assign_task` (allowlisted chores), `delegate_work_order`, `verify_task`, `get_task_queue`, `get_delegation_status`, `get_org_chart`, `get_action_capacity`.
- **Registration/availability:** labor + delegation + observation entries, each once; read tools `'*'`.
- **Handler:** chore and work-order handlers above; cross-entity effects are realized by the existing crop/herd/machinery/water engines through their normal Night passes.
- **Engine mutation:** `taskAssignments` (chore tickets), `workOrders`, `extendedSystems` water/forage/herd seams; no direct crop yield write from a foreman ticket.
- **Scheduler/Night caller:** `runNightDomainPasses` :520-559 runs water, forage, herd and work-window passes; `createLaborSystem` credits worked hours.
- **Persisted state/invariants:** task/worker seams validated at phase boundaries.
- **Observation/alert:** allowlist/blocklist/min-skill tables, span usage (`observe-views.ts:4747-4749`), blocked-order and review-backlog alerts with enabling tools.
- **Ledger/NAV:** chore hours accrue wages; no direct sale/NAV effect from a foreman chore beyond normal enterprise settlement.
- **Exact source symbols:** `TASK_KIND_SPECS`, `planChore`, `FOREMAN_TASK_ALLOWLIST`, `FOREMAN_BLOCKED_OPERATIONS`, `delegationView`, `buildObservation`, `advanceWaterOpsNight`, `advanceForageNight`.
- **Evidence class:** source-verified.

## Assessment

The allowed chores are published and reach the corresponding engines through the existing chore/Night pipeline; blocked spray/harvest are refused before binding, and the observation explains the gate. Caveats: the work-order side has no allowlist (F-M2) and `ditch_mowing`'s specialty requirement is published but not bound (F-M4). No runtime effect magnitude is claimed.
