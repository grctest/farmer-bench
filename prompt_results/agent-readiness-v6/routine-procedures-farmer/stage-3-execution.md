# Stage 3 — Execution (fully functional)

A single `manage_livestock` registration dispatches all five procedure actions through a state-derived handler into a paid, seeded, idempotent engine mutation.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `manage_livestock` `src/farmbench/tools/livestock/livestock.ts:85`; action table `registry-livestock-husbandry.ts:1657-1661` (`dehorn,castrate,tag_id,hoof_trim,dental`); `tag_id` is the real id (`routine-husbandry.ts:52`) |
| Reachable | Pass | source-verified | phase M/A/E; livestock domain; `availableToolsForState` `registry.ts:714`; no hidden opening prereq beyond a herd id |
| Executed | Pass | source-verified | `TOOL_REGISTRY` `registry.ts:578` asserts unique names at construction; `invokeToolCore` validates (`dispatcher.ts:1218`) and normalizes (`dispatcher.ts:1436`) before `tool.invoke` |
| Effective | Pass | source-verified | `applyRoutineProcedure` `routine-husbandry.ts:200`: per-head integer cost `max(1, round(costCents*max(1,herd.head)))`; ledger debit `veterinary`/credit `cash`; `finance.cashCents = accountBalanceCents(ledger,'cash')` |
| Observable | Pass | source-verified | `OK` data includes `costCents`, `complication`, and `ignoredArgs` when caller sends `skill` |
| Settled | Pass | source-verified | double-entry post once; `recordTreatment` only on complication |
| Repeatable | Pass | source-verified | `alreadyRecorded` guard on `{action,yearIndex,day}` returns `PRECONDITION_FAILED` before mutation (handler :~1470) |

## Trace

Schema parity: no hand-written per-action schema was found for these actions; arguments arrive via `manage_livestock` fallback keys, with `skill` removed by `fallbackArgKeysFor` (`input-schema-fallbacks.ts:881`). `normalizeToolArgKeys` mirrors `operator_id → operatorId` (`registry-types.ts:242,325`).

Seeded complication: `uniform(seed,'husbandry.routine',clock.day, rngPhaseCoordinate(clock.yearIndex,'night','routine',herdId), kept.length+1)` with `seed = context?.seed ?? 'farmbench'`. Draw < `procedure.complicationRate` (0.01–0.08). `RNG_STREAMS` isolates `husbandry.routine` (`lat.md/livestock-systems.md`).

Bounds: `MAX_PROCEDURES_PER_HERD = 20` (`routine-husbandry.ts:170`), enforced again by `invariants-extra.ts:516`.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| One registry entry / unique names | source-verified | `registry.ts#TOOL_REGISTRY` :578, `TOOL_BY_NAME` duplicate throw |
| Validate then normalize then invoke | source-verified | `dispatcher.ts:1218,1436` |
| Per-head integer cost and balanced posting | source-verified | `routine-husbandry.ts#applyRoutineProcedure` :200-310 |
| Unique record id per action/day/year | source-verified | `id = PROC-${yearIndex}-${day}-${procedureId}` :259; handler idempotency guard |
| Schema admits `skill` | historical (fixed) | `input-schema-fallbacks.ts:881` filter |

Finding: RP-03 (low, handler/engine code mismatch). No runtime probe.
