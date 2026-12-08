# Stage 3 — Scheduling cuts

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: `set_worker_schedule`, `setStandingDuty`, `delegate_work_order`, `bindRunnableCropWorkOrder`; verify `workerSkillFactor`, `reserveHoursForState`, queueing, and that a qualified cutter is bound to the cut rather than a caller label.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | `workforceToolEntries` (`src/farmbench/tools/registry/workforce.ts:33`); `bindRunnableCropWorkOrder` (`src/farmbench/tools/registry-work-order-zones.ts:269`) | source-verified |
| Reachable | Yes | schedule/duty tools require employed workers; delegation appears once a worker exists (`lat.md/scheduler.md`) | source-visible |
| Executed | Yes | `setStandingDuty` (`src/farmbench/engine/workforce.ts:302`); scheduler binds operators | source-verified |
| Effective | Partially | cut labour is charged at `crop-completion.ts:1601-1603`, but `workerSkillFactor` is **not** applied there (it is used only in the general harvest path, `crop-completion-harvest.ts:1266`), and no cutting duty exists | source-verified |
| Observable/recoverable | Yes | `reserveHoursForState` (`workforce.ts:864`) holds overhead reserve; `WORK_ORDER_REASSIGNED` notice | source-verified |
| Settled/durable | Yes | standing duties persisted and validated (`assertStandingDutiesState`) | source-verified |
| Repeatable/economical | Yes | qualified-hand rotation by interval | source-verified |

## Stage trace

- Tool/schema: `set_worker_schedule`, `set_standing_duty`, `delegate_work_order`, `bindRunnableCropWorkOrder`.
- Handler: `setStandingDuty(state, task, assignees, intervalDays, clock, herdId?)`.
- Engine mutation: duty record `DUTY-<task>-<herd|farm>` with assignees and interval (`workforce.ts:344-363`).
- Scheduler/Night: `src/farmbench/engine/labor-system.ts#createLaborSystem` (line 534) and `src/farmbench/engine/scheduler/index.ts#runScheduler`.
- Persisted state/invariants: `StandingDutyRecord`; `assertStandingDutiesState`.
- Observation/alert: duty completions; reassignment notices.
- Ledger/NAV: wages via payroll.

## Findings

- **FL-01 (Medium):** `setStandingDuty` only accepts a `CareTask` (`workforce.ts:310`; `CARE_TASKS` at `src/farmbench/engine/care.ts:22-39` are husbandry actions). There is no cutting duty and no duty tied to a florist delivery slot, so a crew cannot be scheduled against a cut or a delivery commitment. This confirms the still-open SL-05 at its current owner (delivery slots exist in the specialty programme terms, but no standing duty binds them).

**Result: partially functional.**
