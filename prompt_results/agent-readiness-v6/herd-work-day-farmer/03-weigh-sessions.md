# Stage 3 — Weigh sessions (`manage_herd_work action=weigh`)

**Stage verdict: Partially functional.** The engine path is complete and caller weight cannot invent performance; reachability is degraded by the exported-schema drift (HWM-03) and completion depends on an explicit call after booking (HWM-01). All claims are **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Status | Exact source symbol | Evidence class | Notes |
| --- | --- | --- | --- | --- |
| Exposed | Pass (handler) | `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries` `case 'weigh'` | source-verified | Reads `sessionId|session_id`; operator gate applies; returns full `runWeighSession.data`. |
| Exposed (schema) | Partial | `src/farmbench/tools/registry.ts#fallbackInputSchema` | source-verified | `session_id` is exported; `sessionId` works via handler fallback and broad validation surface (HWM-03 for other actions). |
| Reachable | Pass | `src/farmbench/engine/herd-work.ts#herdWorkCompletionGate`, `#herdWorkPhaseHours` | source-verified | Requires existing session of kind `weigh`, not complete, `NOT_YET_DUE` guard, `CAPACITY_EXCEEDED` guard. |
| Executed | Pass | `src/farmbench/engine/herd-work.ts#runWeighSession` | source-verified | Seeded `uniform(seed,'livestock.condition',day,'weigh:<id>',0)`, marks session `complete` with `completedPhaseKey`, seeds BCS history, `recordDirectHerdChore`. |
| Effective | Pass | `src/farmbench/engine/livestock-breeding.ts#DEFAULT_CULL_WEIGHT_KG`, `#defaultCullPriceCentsPerHead`; `src/farmbench/engine/livestock-processing.ts#processingPayroll` (weight-based payouts); `src/farmbench/engine/livestock-tick-helpers.ts#bodyConditionScore` | source-verified | `avgWeightKg` becomes engine truth and feeds cull quote, processor valuation, cohort market weight, and the live tick's `bodyConditionScore`. |
| Observable and recoverable | Pass | `src/farmbench/tools/registry/animal-care.ts#getWelfareReport`, `#trackCondition`; `src/farmbench/engine/observe.ts#buildObservation` | source-verified | `avgWeightKg` and `conditionScoreHistory` are readable; `bcsTrend` published; rejection codes `NOT_FOUND`, `WRONG_SPECIES`, `ALREADY_CONTAINED`, `NOT_YET_DUE`, `CAPACITY_EXCEEDED`, `UNKNOWN_HERD`, `PRECONDITION_FAILED`. |
| Settled and durable | Pass | `src/farmbench/engine/ledger.ts#postOnceKeyedLedgerEntry`; `src/farmbench/engine/state/invariants-extra.ts#assertHerdWorkState` | source-verified | Overtime (>8 chores/herd/phase) posts once per `(herd,phase,count)`; no caller weight/posting; invariants hold. |
| Repeatable and economical | Pass | `src/farmbench/engine/herd-work.ts#pruneCompletedHerdSessions` | source-verified | One-time completion via `ALREADY_CONTAINED`; seed-derived noise repeats; completed sessions pruned on next booking (HWD-05 resolved). |

## Complete trace

**Public tool/action and exact schema (source-verified).** `manage_herd_work` with `action|verb='weigh'` and `sessionId|session_id`. No `weightKg`/`avgWeightKg` argument is read; any such caller value is never used to set weight.

**Registration and availability predicate (source-verified).** Single entry order 116.1, `livestock` domain, `M/A/E`; livestock-only + phase + operator gates as in stage 2.

**Handler (source-verified).** `case 'weigh'` calls `runWeighSession(state, sessionId, seed)` where `seed` comes from `context.seed` (dispatcher passes `session.run.seed` at `src/farmbench/runner/dispatcher.ts:1543`) and defaults to `'farmbench'`; returns `{...result.data, id: sessionId}` on OK.

**Engine mutation (source-verified).** `runWeighSession`: session lookup (`NOT_FOUND`), kind check (`WRONG_SPECIES`), `session.complete` (`ALREADY_CONTAINED`), `herdWorkCompletionGate`, herd existence, `head>0` (`PRECONDITION_FAILED`); `noise = uniform(seed,'livestock.condition',clock.day,'weigh:'+sessionId,0)`; `avgWeightKg = round((herd.avgWeightKg ?? DEFAULT_CULL_WEIGHT_KG[herd.speciesId] ?? 80) * (0.97 + noise*0.06))`; `bcsHistory = nextBcsHistory({history, conditionScore: herd.conditionScore ?? conditionScoreFromHealth(herd.healthPct ?? 100), head, night:true})` (capped 14 entries); session stamped complete; `recordDirectHerdChore` applied; returns `avgWeightKg`, hours, `directChoresThisPhase`, `choreCapacityBound`.

**Scheduler/Night caller (source-verified).** No Night auto-completion; the explicit tool call is the executor. Night `advanceHerdDetail`/`advanceHerdForTick` later consume `avgWeightKg` to derive live `conditionScore` (`src/farmbench/engine/livestock-tick.ts:1613` passes computed `conditionScore` into `tick.updateLivestock`), so the weigh result propagates into condition drift.

**Persisted state and invariants (source-verified).** `HerdWorkSession.complete/completedPhaseKey`, `HerdState.avgWeightKg`, optional `conditionScoreHistory`, `directChores` phase usage. `assertHerdWorkState` bounds sessions and phases; `src/farmbench/engine/state/invariants-livestock.ts` bounds condition/BCS fields.

**Observation/alert (source-verified).** `get_herd_status` (foundation.ts#herdStatus) and `get_welfare_report`/`track_condition` expose the updated weight/history; `herdWorkAlerts` no longer lists a completed session.

**Ledger/NAV settlement (source-verified).** Booking already posted the 1,500¢ weigh fee (stage 2). Weigh adds only optional overtime via `postOnceKeyedLedgerEntry`; `DEFAULT_CULL_WEIGHT_KG` is species-specific (`dairy_cow/beef_cow_calf 600`, `feedlot 500`, `sheep 80`, `swine 100`, `broiler/layer 2`), so a 500 kg sheep cannot be invented from an unweighed herd (historical HW-05 verified resolved). The seeded multiplier is bounded to `[0.97,1.03)`.

**Exact source symbols (source-verified).** `runWeighSession`, `herdWorkCompletionGate`, `herdWorkPhaseHours`, `recordDirectHerdChore`, `nextBcsHistory`, `conditionScoreFromHealth`, `DEFAULT_CULL_WEIGHT_KG`, `defaultCullPriceCentsPerHead`, `bodyConditionScore`, `assertHerdWorkState`.

**Related findings.** HWM-01 (no work-order activation), HWM-03 (schema drift). No new weigh-specific defect found.
