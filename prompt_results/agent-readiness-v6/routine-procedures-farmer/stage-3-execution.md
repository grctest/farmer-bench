# Stage 3 — Execution (Fully functional)

A single `manage_livestock` registration dispatches all five procedure actions through a state-derived handler into a paid, seeded, idempotent engine mutation.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `manage_livestock` (`livestock/livestock.ts`); action table `registry-livestock-husbandry.ts:1664-1668` (`dehorn,castrate,tag_id,hoof_trim,dental`); `tag_id` is the real id (`routine-husbandry.ts`) |
| Reachable | Pass | source-verified | phase M/A/E; livestock domain; `availableToolsForState` `registry.ts:714` |
| Executed | Pass | source-verified | `TOOL_REGISTRY` asserts unique names; `invokeToolCore` validates (`dispatcher.ts:918`) and normalizes before `tool.invoke` |
| Effective | Pass | source-verified | `applyRoutineProcedure` (`routine-husbandry.ts`): per-head integer cost, ledger `veterinary` debit/`cash` credit, `finance.cashCents` derived from ledger |
| Observable | Pass | source-verified | `OK` data includes cost, complication and `ignoredArgs` for caller `skill` |
| Settled | Pass | source-verified | double-entry post once; `recordTreatment` only on complication |
| Repeatable | Pass | source-verified | `alreadyRecorded` guard on `{action,yearIndex,day}` returns `PRECONDITION_FAILED` before mutation |

## Trace

Complication draw: `uniform(seed,'husbandry.routine',clock.day,rngPhaseCoordinate(...),kept.length+1)`; `RNG_STREAMS` isolates `husbandry.routine` (source-verified). Bounds `MAX_PROCEDURES_PER_HERD=20`, re-asserted by `invariants-extra.ts`. Schema parity: arguments arrive via `manage_livestock` fallback keys with `skill` filtered; `normalizeToolArgKeys` mirrors `operator_id→operatorId`.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| One registry entry / unique names | source-verified | `registry.ts#TOOL_REGISTRY` |
| Validate → normalize → invoke | source-verified | `dispatcher.ts:835,918`; `registry-types.ts:325` |
| Per-head integer cost and balanced posting | source-verified | `engine/routine-husbandry.ts#applyRoutineProcedure` |
| Idempotency guard | source-verified | handler `alreadyRecorded` check |

Finding RP-03 (low, handler/engine code mismatch). No runtime probe.
