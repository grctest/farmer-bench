# Stage 7 — Daily chores (`manage_bees`)

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding HB-01 (no worker binding).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `manage_bees` exposes feeding/mite checks/moves/splits/requeen/harvest | `tools/livestock/apiary.ts:50`, `tools/livestock/registry-livestock-bees-actions.ts` | source-verified |
| Chores post `labor`/`cash` but no `workerAvailable` call | `registry-livestock-bees-actions.ts:1343-1349`, `registry-apiary-harvest.ts:317-329` | source-verified |
| `extractionLabour` assumes crew size default 1 | `engine/apiary-quality.ts:178` | source-verified |
| No bee tasks in `CARE_TASK_SPECS` | `engine/care.ts:19-35` | source-verified |

## Full trace

- **Public tool/schema:** `manage_bees action=feed/treat/plan_move/split/requeen/harvest`.
- **Registration/availability:** apiary tools require colonies; no worker-capacity gate (HB-01).
- **Handler:** bee action handlers mutate `apiary.json` and post labour/cash once; no qualified-worker resolution.
- **Engine mutation:** colony state, honey lots, fees.
- **Scheduler/Night:** nightly via `runTick`.
- **Persisted state/invariants:** colony/lot state; `assertApiaryContracts`.
- **Observation/alert:** apiary status in `buildObservation`.
- **Ledger/NAV:** wage posted once per chore; blocked chore recoverable (source-verified at handler level).
- **Exact symbols:** `apiaryToolEntries` `tools/livestock/apiary.ts:50`; `extractionLabour` `apiary-quality.ts:178`; `CARE_TASK_SPECS` `care.ts:54`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Bee chores mutate persisted state and charge once (pass). No qualified worker bound (HB-01, Medium). Blocked chore recoverable (pass at source).
