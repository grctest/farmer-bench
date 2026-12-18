# Stage 9 - Owner duties and interactions with farm systems

Verdict: **Partial** (owner actions reach the real engines; owner time for several of those engines is not charged, and machine configuration does not consult operator qualification).

Fixed context: seed `farmbench`, ruleset `standard`, opening `standard`, horizon 365 days / 1460 ticks.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
|---|---|---|---|
| Crop work orders bind through the scheduler | source-verified | `scheduler/index.ts#availableOperatorIds` offers `W-owner`; `operatorQualifiedForOperation` owner branch; `createSchedulerSystem` dispatch (1235, 1807) | Holds. |
| Herd chores reach livestock systems | source-verified | `tools/livestock/registry-livestock.ts` milking (1357-1434: owner chosen when no ready specialist, `chosenWorkerId = readyIds[0] ?? 'W-owner'`); `animal-care.ts#bindChoreCrew` (160-197: owner fallback) | Holds mechanically. |
| Owner milking/care hours are charged | source-verified | `registry-livestock.ts` 1808-1834 records hours only for `boundMilker`; owner leaves `boundMilker = null` (1431-1434). `animal-care.ts` 812-823 records only a non-owner worker | Does **not** hold (OWN-04). |
| Machine configuration uses the scheduler's qualification rules | source-verified | `machinery.ts#checkMachineConfigure` (849-870) takes machine/power/attachment inputs only; `registry/machinery-configure.ts` (348) calls it; no operator id or `operatorQualifiedForOperation` call in either | Does not hold as stated: configure validates machine compatibility, not operator qualification. Operator gates live at work-order activation/dispatch. |
| Observations report owner workload and hours | source-verified | `observe.ts` 4650-4663: owner status + hours + span; `readiness.crew` for hands | Holds. |
| Observations report actionable reassignment paths | source-verified | `CAPACITY_SHORTFALL` names `hire_contractor` (scheduler 1393-1400); `WORK_ORDER_REASSIGNED`; `WORKER_ILLNESS` says "reassign scheduled work" without `enablingTool` (labor-system 867-875); injury notice has no enabling tool | Partial. |

## Complete trace

| Layer | Exact symbol | Detail | Status |
|---|---|---|---|
| Tool/schema | field/work-order tools, `manage_livestock` collect, `manage_animal_care`, `machinery configure` | Owner admissible by default | Exposed |
| Availability predicate | `operatorQualifiedForOperation` owner branch; activation owner cap; care/milking owner bypass | Inconsistent gates | Partial |
| Handler | `registry-work-order-activation.ts`, `registry-livestock.ts`, `animal-care.ts`, `machinery-configure.ts` | Real mutations | Executed |
| Engine mutation | work orders, herd milk lots, care records, machine configure stamps | Persisted | Executed |
| Scheduler/Night caller | `runScheduler` progresses owner-bound orders; `runNightDomainPasses` advances herd/care night | Real | Executed |
| Persisted state/invariants | work-order invariants; herd care bounds; machine configure bounds | Durable | Holds |
| Observation | owner block + work orders + herd detail | Visible | Observable |
| Ledger/NAV | milk collect posts inventory/livestock_sales (1792-1804); owner wage zero | Owner unpriced | Unpriced |
| Evidence class | source-verified; runtime not re-probed | | |

## Findings

- OWN-04 (High): direct owner chores (milking, animal care, apiary) book no owner hours or fatigue.
- OWN-12 (Medium): status tools do not disclose the full owner day (see Stage 11).
