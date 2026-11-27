# Recovery — chore-capacity-bypass farmer

## Verdict

**Guarded.** Rejections leave state unchanged and the session usable; no half-applied mutation survives a failed call.

## Design intent (lat.md)

- `lat.md/error-model.md#Validation boundaries` (`:33-39`) requires boundary failures to become "explicit rejections, never partial state".
- `lat.md/tool-domains.md#Result codes` (`:33-39`) maps thrown errors onto stable codes and keeps agent mistakes out of the `HARNESS_ERROR` class.
- The prompt §3.5 requires a rejection to leave the session usable with no half-applied mutation.

## Source verification (source-verified)

- `src/farmbench/tools/registry/community.ts:167-209` (analogous boundary): preconditions return `{state, code, data}` with the **original** state reference before any inventory/cash movement.
- `src/farmbench/engine/delegation.ts:601-634` — every failure in `delegateWorkOrder` returns `{ok:false, code}`; the only state-producing return is at `:635-640` after all checks pass.
- `src/farmbench/engine/workforce.ts:825-845` — `setSpendLimit` returns `{ok:false, state, code}` on unknown worker or invalid limit without calling `upsertWorkerSeam`.
- `src/farmbench/engine/task-assignments.ts:769-793` — `planChore` returns `{ok:false, code, data}` before constructing any `PlannedChore` or seam update.
- `src/farmbench/tools/registry/scheduler.ts` and `registry-work-orders.ts#maybeActivateCropWorkOrder` annotate a proposal without mutating farm state when resources cannot bind.
- Dispatcher-level rollback (`src/farmbench/runner/dispatcher.ts#invokeBatch`) restores mutable seams on a mid-batch failure; the prior audit `adversarial-exploit-farmer` records this as verified (note: its `EX-4` finding is that pre-rollback envelopes retain stale `ok:true`/`stateHash`, a reporting nuance rather than a state leak).

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** each rejection path returns the input state object; no ledger entry, seam write, work-order status change or task record is produced. A subsequent valid call is evaluated against the same state and succeeds normally.
- **Rejection codes:** `VALIDATION_ERROR`, `UNKNOWN_TASK`, `INSUFFICIENT_SKILL`, `APPROVAL_REQUIRED`, `OPERATOR_EXHAUSTED`, `MANAGER_NOT_FOREMAN`, `WORK_ORDER_NOT_QUEUED`, `INVALID_COUNTERPARTY`-style codes with `enablingTool` hints.
- **Score effect:** none on rejection; repeated rejections consume dispatcher rounds (a budget effect), not state or score.

## Gap

No functional gap on the state-recovery property. The known stale-envelope nuance in batch rollback is out of scope for this prompt and is recorded in `prompt_results/testing-readiness/adversarial-exploit-farmer/findings-and-fixes.md#EX-4`.

## Fix direction (prose only)

None required. Optional: include a stable `rejected` status and a machine-readable `remedy` on every chore/delegation rejection so an agent can recover without parsing message text.
