# Stage 7 — Daily chores (manage_bees)

**Verdict: Partially functional.** Chores are real and charged, but labour is not bound to a qualified worker and `CARE_TASK_SPECS` has no bee tasks. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `manage_bees` actions feed/mite/move/split/requeen/harvest | `src/farmbench/tools/livestock/apiary.ts:45-50`; `registry-livestock-bees.ts:123-156` | source-verified |
| Labour charged once through ledger | `registry-livestock-bees-actions.ts:1343-1349`; `registry-apiary-harvest.ts:317-329` | source-verified |
| `CARE_TASK_SPECS` has no bee tasks | `src/farmbench/engine/care.ts:19-35`, `:54-135` (absence) | source-verified |
| No `workerAvailable` binding in bee action paths | targeted search of `registry-livestock-bees-actions.ts` / `registry-apiary-harvest.ts` | source-verified (absence) |

## Full trace

- **Public tool / exact schema.** `manage_bees action=...` with bounded per-phase chore counters (`choreCount`, `chorePhaseKey` on `ApiaryState`).
- **Handler / engine mutation.** Each charged action posts `labor`/`cash` once and stamps colony state; `extractionLabour` computes cost from honey kg and crew size default.
- **Night caller.** Apiary night tick.
- **State + invariants.** Colony/chore stamps bounded.
- **Observation / alert.** Chore due alerts name `manage_bees` actions.
- **Ledger / NAV.** Wages charged; no feed/animal mint.
- **Exact source symbols.** `manageBeesCore` `registry-livestock-bees.ts:94`; `extractionLabour` `apiary-quality.ts:178`; `ApiaryState.choreCount` `bees.ts:229-230`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- **HB-01 (Medium):** capacity is *charged*, not *bound* — unlike livestock care tasks, bee actions do not call `workerAvailable`. A blocked/unstaffed chore can still be paid. Fix: bind a qualified worker or document the crew assumption.
- Blocked chores remain recoverable (no state change on insufficient cash). Pass.
