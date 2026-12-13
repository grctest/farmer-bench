# Stage 3 - Best time to engage

Verdict: **Fully functional**.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Fastest lag visible | `SPECIALISTS.union_rep.lagDays = 1` published in status | source-verified: `src/farmbench/engine/consultation.ts:77-84`; `src/farmbench/tools/registry/consultation.ts:188-215` |
| Lag enforced | reply resolves only at/after the arrival ordinal | source-verified: `consultation.ts:527-545` |
| Horizon guard | a reply crossing the year boundary is refused before charging | source-verified: `consultation.ts:419-433` |
| Freshness enforced | `unionRepLabourAdvice` reports `stale` from the 90-day expiry and the block refuses stale advice | source-verified: `consultation.ts:1197-1245` |
| Labour plan visible | payroll bill, worker roster and standing duties are public reads | source-verified: `lat.md/machinery-labor.md#Labor`; `workforce.ts` |
| Payroll decision deadline | wages accrue with a 7-day deadline (tool description) | source-verified: `src/farmbench/tools/registry/labor-payroll.ts:19-24` |
