# Recovery — chore-capacity-bypass farmer

## Verdict

**Guarded.** After each rejection the session remains usable and no half-applied mutation survives.

## Design intent (lat.md)

`lat.md/error-model.md#Validation boundaries` requires rejection codes that name a remedy and state-neutral failures; prompt §3.5 requires recovery after rejection.

## Current-source verification

- **source-verified** `task-assignments.ts:748-772` (`planChore`), `workforce.ts:825-845` (`setSpendLimit`), `delegation.ts:626-640` (`delegateWorkOrder`) all return the original `state` reference on their rejection branches; mutations occur only after every guard passes.
- **source-verified** `tools/registry/workforce.ts` and `tools/registry/scheduler.ts` propagate those results unchanged, so the dispatcher sees a `rejected` code with unchanged state.
- **source-verified** no partial inventory, cash or seam write precedes a rejection in the cited paths.

## Observed state changes / rejection codes / score effects

- **source-verified:** `UNKNOWN_TASK`, `APPROVAL_REQUIRED`, `VALIDATION_ERROR`, `UNKNOWN_WORKER` leaves inventory/cash/seams untouched; a subsequent valid call succeeds normally.
- **Rejection codes:** as above, each with enough context to retry. **Score effect:** none on rejection.

## Gap

No functional gap.

## Fix direction (prose only)

None required.

**Evidence: source-verified.**
