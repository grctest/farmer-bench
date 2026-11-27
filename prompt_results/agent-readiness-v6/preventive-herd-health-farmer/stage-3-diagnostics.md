# Stage 3 — Diagnostics

## Stage verdict

Partially functional. Diagnostics charge veterinary cash and persist seeded noisy results, but `operatorSkill` defaults to 1 so skill floors never bind, and results other than FEC do not drive production/treatment/sale decisions (source-verified; runtime not re-probed).

## Scope

Verify `run_herd_diagnostic kind=... operatorSkill=...`: skill authority, seeded noisy results, veterinary-account charges, result persistence, repeat calls, and whether pregnancy/lameness/FEC/SCC outputs drive any decision.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `run_herd_diagnostic` in `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries`. | source-verified |
| Provider schema / fallback / aliases | `herdId`, `kind`, `operatorSkill` (default 1 at `registry/herd-health.ts:67`). | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | `herdHealthToolEntries` diagnostic invoke. | source-verified |
| Engine mutation | `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` (:135-215): skill floor check (:150), seeded `uniform` result (:165), cash gate (:156), task status/result write (:171), `postLedgerEntry` (:217). `HEALTH_TASKS.minSkill` 0.4–0.6. | source-verified |
| Scheduler / Night caller | FEC result feeds drench via `src/farmbench/tools/registry/herd-work.ts:52-70`; other results read only by status tools. | source-verified |
| Persisted state / invariants | Task `result`, `lastDoneDay/YearIndex`; unique notice ids; `assertStateInvariants`. | source-verified |
| Observation | `get_herd_health_status` results. | source-verified |
| Ledger / NAV / scoring | Veterinary charge via `postLedgerEntry`; `scoreFarmRun`. | source-verified |

## Positive path

A skilled operator runs a due SCC/FEC diagnostic; a noisy result is persisted, a veterinary charge posts once, and FEC feeds a drench decision.

## Negative / guard path

Insufficient cash or unknown herd/task returns a specific code. Skill floors cannot bind at the default (PHH-4); repeats are allowed (PHH-6).

## Citations

`src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` (:135-224), `#HEALTH_TASKS`; `src/farmbench/tools/registry/herd-health.ts:67`; `src/farmbench/tools/registry/herd-work.ts:52-70`; `src/farmbench/engine/livestock-disease.ts:106`.

## Stage findings

- **PHH-4 — Low — still-open:** default skill bypasses all floors; see findings-and-fixes.md.
- **PHH-6 — Medium:** repeats allowed; see stage 2.
