# 04 — Auto resume

## Question
Does `autoResumeDecision` resume only when conditions and bounds allow?

## Documented intent
`lat.md/scheduler.md:53`: decision order — past-cap/closed-window cancel → operator hold → work-window hold → gate/operator hold → resume.

## Source-verified trace
`src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision:502-590` implements exactly that order. Live callers: `src/farmbench/engine/scheduler/index.ts:1445`, `:1526`, `:2004` (night plan); `src/farmbench/tools/registry/scheduler.ts:354` (activate), `:1112` (resume check), `:1252` (resume). `#autoResumePlan:645-653` builds the plan; `src/farmbench/engine/scheduler/index.ts#applyResumeDecisionPlan:1776-1833` applies cancel/resume with machine+operator re-validation.

## Verdict
**PARTIAL (Low).** The state machine is live on five paths. Morning engine paths at `scheduler/index.ts:1453` and `:1534` pre-filter operators and pass `operatorAvailable:true`, so its internal `NO_OPERATOR` branch is unreachable there — a duplicated gate, not a broken resume.

## Fix
Consolidate operator-availability into `autoResumeDecision` rather than pre-filtering outside it.

**Evidence:** source-verified (`carry-over.ts#autoResumeDecision`, `#autoResumePlan`, live callers in `scheduler/index.ts` and `registry/scheduler.ts`).
