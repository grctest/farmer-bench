# Stage 6 — Terminal rebinding

Question: can a done/cancelled order be rebound to a new field or operation?

## What works

- **source-verified** `ALLOWED.complete`, `ALLOWED.cancelled` and `ALLOWED.failed` are empty
  arrays (work-orders.ts:578-580), so every `assertTransition`-guarded writer refuses a
  terminal order: `reserveWorkOrder`, `activateWorkOrder`, `queueWorkOrder`, `pauseWorkOrder`,
  `cancelWorkOrder`, `failWorkOrder` and `completeWorkOrder`.
- **source-verified** terminal transitions also release bindings through
  `withReleasedBindings` (`machineId: null`, `operatorId: null`), so a completed order does not
  hold capacity.
- **source-verified** `completeWorkOrder` returns the same order when already complete
  (idempotent) rather than rebinding it.
- **source-verified** there is no engine function that writes `fieldId` or `operation` on an
  existing order; rebinding would require reserving/activating, which is refused.

## Gaps

- `resumeWorkOrder` on a terminal order is refused only by its own status check, and that
  refusal is a `TypeError` (see stage 5), so the protection is present but misclassified.

## Fix

- Use `assertTransition` inside `resumeWorkOrder` so the terminal refusal shares the domain
  error path.
