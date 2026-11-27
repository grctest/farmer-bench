# 04 — Auto resume

## Question
Does `autoResumeDecision` resume only when conditions and bounds allow?

## Documented intent
Docs: decision order is past-cap/closed-window cancel → operator hold → work-window hold → gate/operator hold → resume.

## Source-verified trace
`carry-over.ts#autoResumeDecision`:502-590; live callers: `scheduler/index.ts`:1445,1526,2004 (night plan), `tools/registry/scheduler.ts`:347 (activate), :1105 (check), :1245 (resume). `applyResumeDecisionPlan` (`scheduler/index.ts`:1776-1833) applies cancel/resume with machine+operator re-validation.

## Runtime probe
Not probed (requires a paused order); source-verified caller chain complete.

## Verdict
**PARTIAL:** the decision is live on four tool paths and the night plan. But the engine morning paths pass `operatorAvailable: true` (`scheduler/index.ts`:1453,1534) after their own pre-filter, so `NO_OPERATOR` inside the state machine is unreachable there — the operator gate is duplicated outside the decision.

## Finding and fix
Consolidate operator availability into `autoResumeDecision` instead of pre-filtering.

**Fix:** Low
