# Stage 3 — Fatigue gate

Question: does an over-fatigued operator fail the binding gate rather than bind anyway?

## What works

- **source-verified** a bound operator at fatigue >= 90 (worker) or owner fatigue >= 90 is paused on the next dispatch with zero progress (`scheduler/index.ts:860-905`).
- **source-verified** `operatorQualifiedForOperation` calls `workerAvailable(worker, ...)` for hands and checks owner fatigue >= 90 (`:282-283,309`), so a fatigued operator is not selected for a new binding.
- **source-verified** the activation gate independently refuses an owner with `OPERATOR_EXHAUSTED` (fatigue >= 90 or wellbeing score < 30) and a hand with `OPERATOR_EXHAUSTED` (fatigue >= 90, injury or illness) (`registry-work-order-activation.ts:280-350`).
- **source-verified** `availableOperatorIds` applies the Night overtime band, and `fatigueCapacityMultiplier` reduces crew hours from fatigue/sleep debt/stress (`capacity.ts:88-108`).

## Gaps

- The owner is checked only at binding (>= 90) and not re-paused by the active loop using the same wellbeing score (< 30) the activation gate uses; the active loop checks only fatigue >= 90 (`scheduler/index.ts:862-866`). A stressed, low-score owner can stay bound while a fresh binding would be refused.

## Fix

- Use `ownerWellbeingScore` in the active-loop exhaustion check so binding and continuation share one threshold.
