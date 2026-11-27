# Stage 3 — Deficiency evidence (fully functional)

`set_mineral_deficiencies` derives flags from state; caller-reported flags cannot create or clear economic/health effects.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `manage_livestock action=set_mineral_definitions` aliases `set_deficiencies`/`record_deficiencies` (`registry-livestock-followups.ts:1381-1383`) |
| Reachable | Pass | source-verified | livestock domain |
| Executed | Pass | source-verified | `deficienciesFollowup` `registry-livestock-followups.ts:795-830` |
| Effective | Pass | source-verified | `flags = deriveMineralDeficiencies(herd)`; `setMineralDeficiencies(herd, flags)`; caller flags echoed in `ignoredArgs` and `source:'state-derived'` |
| Observable | Pass | source-verified | result includes derived flags and balance |
| Settled | Pass | source-verified | chain-audit note "assessed from state" |
| Repeatable | Pass | source-verified | deterministic |

## Trace

`deriveMineralDeficiencies` (`livestock-nutrition.ts:~225`) raises `minerals low` only when inventory < 2× daily need, `low condition` at conditionScore < 2.5, `poor health` at healthPct < 60. `setMineralDeficiencies` itself accepts arbitrary flags (dedupe/slice 16), but the only live caller passes state-derived flags, so the handler path is safe.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Caller flags ignored at handler | source-verified | `registry-livestock-followups.ts:803-830` |

No finding at this stage. No runtime probe.
