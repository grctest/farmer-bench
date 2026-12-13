# Stage 3 - Fatigue gate

## Enforced where

- Hired hands: `workerAvailable` refuses `fatigue >= 90` (`engine/labor.ts:473`), and `operatorQualifiedForOperation` calls it (`index.ts:320`). An already-bound hand crossing the cutoff pauses with zero progress (`index.ts:855-870`).
- Owner: `operatorQualifiedForOperation` refuses `wellbeing.fatigue >= 90` (`index.ts:295`); dispatch pauses an exhausted bound owner (`index.ts:847-863`).
- Activation tool: refuses owner fatigue >= 90 or wellbeing score < 30 (`registry-work-order-activation.ts:264-277`) and hired-hand fatigue >= 90, injury or illness (`:318-345`).
- Repair auto-resume: `operatorCanResumeRepair` requires employed, uninjured, not ill and fatigue < 90 (`engine/machinery-system.ts:1055-1065`).

## Does an over-fatigued operator fail rather than bind?

Yes on every binding path traced. The scheduler filters candidates before binding and pauses existing bindings; the tool refuses before reserving; the repair path checks before resuming.

## What works

Fatigue is a hard gate, not a warning, and it is applied to both new and existing bindings.

## What is missing

- The cutoff is a cliff at 90 with no graded check - consistent with docs, but note the owner's activation gate is stricter (wellbeing score) than the dispatch gate (F2).
