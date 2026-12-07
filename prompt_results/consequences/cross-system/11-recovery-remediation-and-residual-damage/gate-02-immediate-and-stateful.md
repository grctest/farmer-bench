# Gate 2 — Immediate and stateful

**Verdict: pass.**

Recovery's first effect is a persisted treatment/hold/residue/repair/grade/stand/head mutation.

| Field | Trace |
|---|---|
| Public tool/action and schema | treatment, clean, repair, dry, replant, cull tools |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `livestock-health.ts#recordTreatment` writes a `TreatmentRecord` with `startedTick`+`withdrawalTicks`; `sprayer-hygiene.ts#cleanSprayer` clears machine residue and recomputes field debit; `shop.ts#openRepairJob` writes `outOfService`/`readyTick`/job; `drying.ts#estimateDrying` returns shrink/cost; `livestock-value.ts#removeHeadAndValue` writes head and value together |
| Scheduler/Night caller | Night repairs, lay-up drain |
| Persisted state | treatments, hold stamps, contamination maps, repair jobs, lot grade/moisture, herd head/value, block history |
| Observation/alert | recovery notices (`REPAIR_COMPLETED`, treatment/withdrawal, block alerts) |
| Recovery action | the action itself |
| Buyer/disposal gate | sale gate reads the hold |
| Ledger/NAV settlement | paid charges post immediately where the action is paid |
| Exact source symbol | `src/farmbench/engine/livestock-health.ts#recordTreatment`; `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer` |
| Evidence class | source-verified |
