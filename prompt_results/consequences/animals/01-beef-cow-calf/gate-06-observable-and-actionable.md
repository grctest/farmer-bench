# Gate 6 — Observable and actionable (beef cow-calf)

The agent can see cause, severity, affected herd id, deadline and enabling tool before a starving, dystocic or diseased cow becomes unsaleable.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_herd_status`, `get_herd_health_status`, `get_cull_quote` and `manage_livestock action=standstill_status` are provider-visible tools with `herdId`/`speciesId` args. | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`; `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries`; `src/farmbench/tools/registry/quotes.ts#get_cull_quote`; `src/farmbench/tools/livestock/registry-livestock.ts#cullQuoteForHerd` |
| Registration/availability predicate | `careStatus` requires a care ledger but still reports `hasLedger=false` and reasons; `healthProgrammeCoverage` returns 100 when nothing is scheduled, so an empty programme is not a hidden penalty. | `src/farmbench/engine/care.ts#careStatus`; `src/farmbench/engine/herd-health-programme.ts#healthProgrammeCoverage` |
| Handler | `careStatus` derives `neglected`, `healthPenaltyPerDay` and per-task ages; `dueHealthTasks` caps at 20 and `herdHealthAlerts` escalates past 30 days; `cullQuoteForHerd` reports class and months late. | `src/farmbench/engine/care.ts#careStatus`; `src/farmbench/engine/herd-health-programme.ts#dueHealthTasks`, `#herdHealthAlerts`; `src/farmbench/tools/livestock/registry-livestock.ts#cullQuoteForHerd` |
| Engine mutation | No mutation in the read path; `buildObservation` merges herd observations and alerts from `enterpriseAlerts` without changing production state. | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-alerts.ts#enterpriseAlerts` |
| Scheduler/Night caller | `advanceHerdForTick` emits `careOverdueNotice` and calving/dry-off notices with year/day/phase; `enterpriseAlerts` re-reads them each observation. | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/observe-alerts.ts#enterpriseAlerts` |
| Persisted state | `HerdState.disease`, `healthPct`, `treatments`, `care.recentTasks`, `movements`, `breeding.daysBred` and `notices` are the disclosed source of every alert. | `src/farmbench/engine/state/herd-state.ts#HerdState`; `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` |
| Observation/alert | `HerdObservation` publishes welfare and care; attrition alert says "call get_herd_status and treat to avoid attrition"; calving notice says "check colostrum and housing"; `reserveAlerts` names the enabling action. | `src/farmbench/engine/observe.ts#HerdObservation`; `src/farmbench/engine/observe-alerts.ts#enterpriseAlerts`; `src/farmbench/engine/livestock-reserves.ts#reserveAlerts` |
| Recovery action | Each gate code maps to `livestockSaleEnablingTool`: `QUARANTINE_BLOCK` → `standstill_status`, `CERTIFICATE_REQUIRED` → `movement`, `DEADSTOCK_NOT_SALEABLE` → `depopulate`, `TRACEABILITY_INCOMPLETE` → `inspect`. | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool`, `#LIVESTOCK_SALE_GATE_CODES` |
| Buyer/disposal gate | `liveHeadSaleGateBlock` returns the same code/data an agent saw in observation, including `withdrawalTicksRemaining` and `blockedIds`. | `src/farmbench/tools/livestock/registry-livestock.ts#liveHeadSaleGateBlock`; `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` |
| Ledger/NAV settlement | Observation carries `navCents`/`forcedLiquidationNav` readouts; no observation entry posts a ledger row, so advisory text is never counted as cash. | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav` |

Verdict: Fully functional
Evidence class: source-verified
