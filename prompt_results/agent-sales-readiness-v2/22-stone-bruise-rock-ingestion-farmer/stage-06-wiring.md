# Stage 6 - Wiring

Inspect `crop-completion.ts` wiring; are the stone and rock helpers called at harvest, not just exported?

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| `crop-completion.ts` role | forwards `rockTrapEngaged` into harvest | `src/farmbench/engine/crop-completion.ts:1670`, `:1768` | source-verified |
| Actual harvest call site | `rockIngestionOutcome({...})` | `src/farmbench/engine/crop-completion-harvest.ts:857-864` | source-verified |
| Actual stone call site | `stoneBruiseDockagePct(stoneLoad)` | `src/farmbench/engine/crop-completion-harvest.ts:692-697` | source-verified |

## Trace

The helpers are genuinely called at harvest. The prompt's file citation is stale: the wiring
lives in `crop-completion-harvest.ts`, while `crop-completion.ts` only threads the trap flag.

## Verdict

Fully functional. Documentation reference drift recorded as F22-2.
