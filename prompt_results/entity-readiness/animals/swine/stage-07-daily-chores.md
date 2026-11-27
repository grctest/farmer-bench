# Stage 7 — Daily chores

**Verdict: Mostly functional.** Feeding, water, cleaning, health observation and movement chores bind labour and post wages once. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `CARE_TASK_SPECS` feed/water/bedding/clean/inspect/deworm/vet | `src/farmbench/engine/care.ts:54-135` | source-verified |
| Worker binding by task hours | `src/farmbench/engine/workforce.ts:254`, `:874-910` | source-verified |
| Wage posting once per task | `care.ts:374`, `:603` | source-verified |
| Idempotent stamps prevent double-claim in a phase | `src/farmbench/engine/species-husbandry.ts:65-95` | source-verified |

## Full trace

- **Public tool / exact schema.** `husbandry_task` with task ids; worker/crew hours from task spec.
- **Registration / availability.** Provider-visible care domain; blocked chores remain unperformed.
- **Handler / engine mutation.** Task posts `labor`/`cash`, records task on herd, updates health by spec delta.
- **Scheduler/Night caller.** Care staleness feeds `careStatus` and `herdWelfare`.
- **Persisted state + invariants.** `herd.care.recentTasks`, bounded.
- **Observation / alert.** Overdue chores named with enabling tools.
- **Ledger / NAV.** Wages charged once; no feed/animal mint from chores.
- **Exact source symbols.** `CARE_TASK_SPECS` `care.ts:54`; `recordCareTask` `care.ts:374`; `workerAvailable` `workforce.ts:254`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- "Ventilation checks" are a persisted pasture/housing seam, not a literal `CARE_TASK_SPECS` task id — SW-07 (Low).
- Skipped chore is recoverable: no state mutation and no charge on precondition failure. Pass.
