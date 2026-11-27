# 03 — Condition check

## Question
Does `resumeConditionsMet` gate auto-resume on real state?

## Documented intent
Docs: unmet gates hold the order until fresh conditions are observed.

## Source-verified trace
`carry-over.ts#resumeConditionsMet`:144-188 checks six gates against `ObservedConditions`; live callers `autoResumeDecision`:574 and `predictedClearTick`:391. Engine feeds `observedConditionsForOrder(...)` at `scheduler/index.ts`:1454,1536,2015 and `resumeContextFor` in `tools/registry/scheduler.ts`.

## Runtime probe
Not probed (needs engineered field/weather state).

## Verdict
**WORKS** — every automatic resume in the engine passes through this gate with engine-derived observations; caller-supplied conditions are explicitly rejected (`registry/scheduler.ts`:1230-1234).

## Finding and fix
No defect.

**Fix:**
