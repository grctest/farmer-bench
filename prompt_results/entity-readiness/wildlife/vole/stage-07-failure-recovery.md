# Stage 7 - Failure modes and recovery

Question: are the six failure cases specific, non-destructive and recoverable?

## Evidence matrix

| Case | Behaviour | Evidence | Class | Result |
|---|---|---|---|---|
| Out-of-season/bare scout | no-op record, fee charged, activation claimed | `src/farmbench/engine/wildlife.ts:804-809`; `src/farmbench/tools/registry/wildlife.ts:47-59,66-107` | source-verified | **fail** (WLD-vole-H1) |
| Stale observation | status stale, null pressure; hidden damage continues | `wildlife.ts:594-630,506-532` | source-verified | pass (honest) |
| Twelve-record cap | `RECORD_CAP_EXCEEDED` | `wildlife.ts:801-803` | source-verified | pass |
| Four-control cap | `RECORD_CAP_EXCEEDED` | `wildlife.ts:689-691` | source-verified | pass |
| Insufficient cash (scout) | enabling tool + amounts | `registry/wildlife.ts:49-59` | source-verified | pass |
| Insufficient cash (install) | ids only | `wildlife.ts:696-698`; `registry/wildlife.ts:157` | source-verified | partial (WLD-vole-L5) |
| Habituation | decaying efficacy, derived expiry | `wildlife.ts:274-293` | source-verified | pass (no alert) |
| Duplicate | `DUPLICATE_CONTROL` | `wildlife.ts:683-688` | source-verified | pass |
| Unknown field/product | specific codes | `wildlife.ts:680-682`; `registry/wildlife.ts:41-43,132-134` | source-verified | pass |

## Trace

Only the all-zero first scout charges without recording. Every other rejection returns before mutation. The install shortfall lacks the enabling tool and amounts that the scout path provides.

## Verdict

Failure/recovery: **partially functional**.
