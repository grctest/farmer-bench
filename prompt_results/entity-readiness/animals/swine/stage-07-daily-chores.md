# Stage 7 — Daily chores

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding SW-07 (Low, doc drift).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `CARE_TASK_SPECS` exposes feeding/watering/cleaning/health/movement chores | `engine/care.ts:54-135` | source-verified |
| Chores bind qualified worker capacity, charge wages once | `care.ts:603`, `task-assignments.ts:791` | source-verified |
| Skipped/blocked chore stays recoverable | `care.ts:284-306` | source-verified |
| "Ventilation check" is a persisted seam, not a care-task id | `care.ts:54-135` | source-verified |

## Full trace

- **Public tool/schema:** `husbandry_task`/`care` with `task` ids.
- **Registration/availability:** wage chores require worker capacity.
- **Handler:** `performCare` validates spec, resolves worker, mutates herd/housing state, posts wages once.
- **Engine mutation:** reserves, health, housing/ventilation state.
- **Scheduler/Night:** recurring via `advanceHerdDetail` and `advanceHerdForTick` (`runTick`).
- **Persisted state/invariants:** care stamps; duplicate-in-tick idempotency; `state/invariants.ts:104`.
- **Observation/alert:** due-care alerts (`care.ts:284-306`, `observe-alerts.ts`).
- **Ledger/NAV:** wage once; skipped chore posts nothing and remains recoverable.
- **Exact symbols:** `CARE_TASK_SPECS` `care.ts:54`; `performCare` `care.ts:374`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Chores bind capacity and mutate state (pass). No feed/animal minting (pass). Ventilation id absent from care specs (SW-07, low).
