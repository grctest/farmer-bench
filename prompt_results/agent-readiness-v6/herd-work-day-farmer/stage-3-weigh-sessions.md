# Stage 3 — Weigh sessions (herd-work day)

**Stage verdict:** Fully functional.

**Scope:** `manage_herd_work action=weigh` with `sessionId`/`session_id`; seeded reading, `DEFAULT_CULL_WEIGHT_KG` fallback, average-weight update, one-time completion and downstream cull/processor valuation.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries` | source-verified | M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/registry/herd-work.ts` (`session_id`) | source-verified | Alias handled. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Routes to `runWeighSession`. |
| Handler | `src/farmbench/tools/registry/herd-work.ts` | source-verified | Resolves session id. |
| Engine mutation | `src/farmbench/engine/herd-work.ts#runWeighSession` (212–278), `src/farmbench/engine/livestock-breeding.ts#DEFAULT_CULL_WEIGHT_KG` | source-verified | Seeded 0.97–1.03 reading; BCS history seeded. |
| Scheduler / Night caller | `src/farmbench/engine/herd-work.ts#herdWorkCompletionGate` (224–225) | source-verified | Due-day + capacity gate. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts` | source-verified | One-time completion (`ALREADY_CONTAINED`). |
| Observation | `src/farmbench/tools/registry/foundation.ts` (305–308) | source-verified | `avgWeightKg` + `weightEstimated`. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts`, downstream cull/processor valuation | source-verified | Weight affects sale value. |

## Positive path

`runWeighSession` computes a seeded baseline reading (`avgWeightKg ?? DEFAULT_CULL_WEIGHT_KG[species] ?? 80`) with 0.97–1.03 noise, seeds `conditionScoreHistory` via `nextBcsHistory`, stamps the session complete once, and returns `avgWeightKg` plus hours; `herdWorkCompletionGate` enforces due day and capacity (herd-work.ts:224–225).

## Negative / guard path

A caller cannot pass a weight argument to invent performance — the reading ignores caller weights; completion is rejected before due day (`NOT_YET_DUE`) and on a second call (`ALREADY_CONTAINED`). No stage-specific defect source-verified.

## Findings

None.
