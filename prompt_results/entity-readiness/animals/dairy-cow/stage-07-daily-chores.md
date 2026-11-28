# Stage 7 — Daily chores (milking/TMR/tank)

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. No current finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `CARE_TASK_SPECS` exposes milking/feed/water/health chores | `engine/care.ts:54-135` (milking at `:125`) | source-verified |
| Chores bind worker capacity and charge wages once; 2x vs 3x changes cost & mastitis | `care.ts:123/:603`, `task-assignments.ts:791`, `livestock-disease.ts` | source-verified |
| Blocked/skipped chore recoverable, not paid and forgotten | `care.ts:284-306` | source-verified |

## Full trace

- **Public tool/schema:** `husbandry_task`/`care` with milking/feed/water/tank task ids.
- **Registration/availability:** wage chores require qualified worker capacity.
- **Handler:** `performCare` validates spec, resolves worker, mutates herd/tank state, posts wages once.
- **Engine mutation:** milking schedule stamps feed/tank/health; milking frequency affects mastitis hazard.
- **Scheduler/Night:** recurring via `advanceHerdDetail` and `advanceHerdForTick` (`runTick`).
- **Persisted state/invariants:** care stamps, tank temp; `state/invariants.ts:104`.
- **Observation/alert:** due-care alerts (`care.ts:284-306`, `observe-alerts.ts`).
- **Ledger/NAV:** wage once; skipped chore posts nothing and remains recoverable.
- **Exact symbols:** `CARE_TASK_SPECS` `care.ts:54`; `performCare` `care.ts:374`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Milking/TMR/tank chores bound and consequential (pass). 2x vs 3x changes labour and mastitis (pass). No double-claim in a tick (pass).
