# Stage 4 — SCC (milk-quality farmer)

**Stage verdict: Partially functional.** SCC diagnostics, mastitis treatment, discounts and rejection are live, but thresholds are scattered across modules without one published table (MC-03).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| SCC programme scheduling/diagnostic/due tasks | `HEALTH_TASKS`, `scheduleHealthProgramme`, `runHealthDiagnostic`, `dueHealthTasks` (`engine/herd-health-programme.ts`) | source-verified | pass |
| Mastitis at >250k; withdrawal on treatment | `livestock-systems.md#Preventive herd health` (source `herd-health-programme.ts#runHealthDiagnostic`) | source-verified | pass |
| Discount tiers 200/400/1000 | `milkSccDiscountFactor:568` (`dairy-operations.ts`) | source-verified | pass |
| Welfare bands 200/400 and sale rejection 400 across modules | `livestock-welfare.ts`, `livestock-sale-gate.ts`, `dairy-operations.ts:568` | source-verified | MC-03 (Low) |

## Complete trace

- **Public tools:** `schedule_health_programme kind=scc`, `run_herd_diagnostic kind=scc` (`herdHealthToolEntries:20`).
- **Registration / availability predicate:** phase/domain gating; `availableToolsForState:715`; caller skill via `operatorSkill`.
- **Handler → engine:** `runHealthDiagnostic` charges vet account, seeded result, records mastitis/treatment; `withdrawalTicksRemaining` gates sale.
- **Scheduler / Night caller:** `dueHealthTasks` alerts; Night treatment clock.
- **Persisted state / invariants:** SCC/treatment records; `assertLivestock`.
- **Observation / alert:** SCC bands in welfare/health readouts.
- **Ledger / NAV:** balanced vet/cash posting; SCC discount at sale.
- **Repeatability:** repeat diagnostics.

**MC-03 (Low):** publish one `MILK_SCC_THRESHOLDS` constant imported by all consumers. Positive: all readouts agree on the same threshold set. Negative: changing a threshold updates pricing and diagnosis together.
