# Stage 7 - Failure modes and recovery

Question: are the six failure cases specific, non-destructive and recoverable?

## Evidence matrix

| Case | Behaviour | Evidence | Class | Result |
|---|---|---|---|---|
| Out-of-season/bare scout | no-op record but fee charged and `seamActive:true` reported | `src/farmbench/engine/wildlife.ts:804-809`; `src/farmbench/tools/registry/wildlife.ts:47-59,66-107` | source-verified | **fail** (WLD-crow-H1) |
| Stale observation | status labels stale, null pressure; damage continues hidden | `wildlife.ts:594-630,506-532` | source-verified | pass (honest) |
| Twelve-record cap | `RECORD_CAP_EXCEEDED` | `wildlife.ts:801-803` | source-verified | pass |
| Four-control cap | `RECORD_CAP_EXCEEDED` | `wildlife.ts:689-691` | source-verified | pass |
| Insufficient cash (scout) | `INSUFFICIENT_FUNDS` + enabling tool + amounts | `registry/wildlife.ts:49-59` | source-verified | pass |
| Insufficient cash (install) | `INSUFFICIENT_FUNDS` with only ids | `wildlife.ts:696-698`; `registry/wildlife.ts:157` | source-verified | partial (WLD-crow-L5) |
| Habituation | efficacy decays, expiry derived | `wildlife.ts:274-293` | source-verified | pass (no proactive alert) |
| Duplicate | `DUPLICATE_CONTROL` | `wildlife.ts:683-688` | source-verified | pass |
| Unknown field/product | specific codes | `wildlife.ts:680-682`; `registry/wildlife.ts:41-43,132-134` | source-verified | pass |

## Trace

All rejections return before mutation except the all-zero first scout: the engine deliberately no-ops, the tool does not notice, and the cash is gone. Recovery requires scouting a planted field in season. Other codes are specific and leave state untouched; the install shortfall lacks the recovery detail the scout path provides.

## Verdict

Failure/recovery: **partially functional**.
