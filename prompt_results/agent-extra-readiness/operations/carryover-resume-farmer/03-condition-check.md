# 03 — Condition check

## Question
Does `resumeConditionsMet` gate auto-resume on real state?

## Documented intent
`lat.md/scheduler.md:53`: unmet gates hold the order until fresh conditions are observed; decision order is specified.

## Source-verified trace
`src/farmbench/engine/scheduler/carry-over.ts#resumeConditionsMet:144-188` checks all six gates against `ObservedConditions` (including `lightning_clear`/`lightningWindow`). Live callers: `#autoResumeDecision:574` and `#predictedClearTick:391`. Engine-derived observations are built by `observedConditionsForOrder(...)` at `src/farmbench/engine/scheduler/index.ts:2015` and `resumeContextFor(...)` in `tools/registry/scheduler.ts`; caller-supplied `conditions` are rejected as authority (`registry/scheduler.ts:1230-1234` region).

## Verdict
**WORKS (source-verified).** Every automatic resume passes through the gate with engine-derived observations, not caller-asserted truth.

## Fix
None.

**Evidence:** source-verified (`carry-over.ts#resumeConditionsMet`, live callers `#autoResumeDecision:574`, `#predictedClearTick:391`, `scheduler/index.ts:2015`, `registry/scheduler.ts#resumeContextFor`). No runtime probe for gated weather state was run.
