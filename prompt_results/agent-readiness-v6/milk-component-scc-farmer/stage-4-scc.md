# Stage 4 — SCC (Partially functional)

SCC diagnostics, results, mastitis treatment and discount bands are live, but thresholds are duplicated across modules.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `schedule_health_programme kind=scc`, `run_herd_diagnostic kind=scc` registered (`herdHealthToolEntries`) |
| Executed | Pass | source-verified | `scheduleHealthProgramme`, `runHealthDiagnostic`, `dueHealthTasks` (`engine/herd-health-programme.ts`) |
| Effective | Pass | source-verified | `sccApplied` feeds `deriveMilkComponents`/`milkComponentPricing` at collect (`registry-livestock.ts:1338-1348`); mastitis treatment changes sale quality |
| Consistency | Fail | source-verified | mastitis >250, welfare 200/400, sale 400, discount 200/400/1000 split across modules (MC-03) |

## Trace

`runHealthDiagnostic` records an SCC result; `milkSccDiscountFactor` (`dairy-operations.ts:568`) and `livestock-welfare.ts` SCC bands consume it. Caller `operatorSkill` is accepted by the programme, but collect-time pricing uses the bound milker skill (stage 3), so diagnosis and pricing skill seams differ. No single threshold authority exists.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| SCC diagnostic live | source-verified | `engine/herd-health-programme.ts#runHealthDiagnostic` |
| Threshold drift | source-verified | `herd-health-programme.ts`, `livestock-welfare.ts`, `dairy-operations.ts:568` |

Finding MC-03 (low). No runtime probe.
