# Findings and fixes — paused TTL and overdue bump

Verdict **READY-WITH-GAPS**: the TTL, bump cap and overdue horizon are enforced and persisted,
but the boundaries disagree and the countdowns are not observable.

## F1 [Medium] Pause TTL and overdue horizon disagree by one day

- **Where:** `src/farmbench/engine/scheduler/carry-over.ts#isPastAutoCancelThreshold` uses `>=` (:99-101) while `#overdueCancelDue` uses `>` (:550-559), for equal constants (21, :90,:108).
- **Why:** both are documented as mirroring each other; an overdue order survives an extra day, and an agent cannot predict the cancel day from the docs.
- **Fix:** use `>=` in `overdueCancelDue` (or document the strictness); share one comparator.
- **Evidence:** source-verified.

## F2 [Medium] Night TTL bypasses the shared comparator and the kind rule

- **Where:** `scheduler/index.ts:2360-2364` compares inline and cancels every paused kind; `autoResumeDecision` uses `isPastAutoCancelThreshold` and `isPausableCancelKind` (carry-over.ts:655-667).
- **Why:** the helper's doc claims both paths call it, and the kind parity claimed in `autoResumeDecision` does not hold on the Night path.
- **Fix:** call the comparator and route both through one cancel decision.
- **Evidence:** source-verified.

## F3 [Medium] Resume guards throw `TypeError` (harness fault)

- **Where:** `carry-over.ts#autoResumeDecision` (:648), `#reassignStaleMachine` (:427), `#parseResumeConditions` (:160-194), `work-orders.ts#resumeWorkOrder` (:847,850); classified by `tools/tool-codes.ts#classifyToolError` (tool-codes.ts:912-928).
- **Why:** agent-correctable input becomes `HARNESS_ERROR`.
- **Fix:** throw `FarmBenchValidationError`/`FarmBenchError('VALIDATION_ERROR', ...)`.
- **Evidence:** source-verified.

## F4 [Low] No countdown to auto-cancel in the observation

- **Where:** order views (`observe.ts:3767-3772`, `registry/scheduler.ts:1296`).
- **Why:** `pausedDays`/`overdueDays`/`autoCancelInDays` must be recomputed by the agent.
- **Fix:** publish them.
- **Evidence:** source-verified.

## F5 [Low] Overdue cancel skips the sunk-cost booking

- **Where:** `scheduler/index.ts:2412` calls `cancelWorkOrder` directly; `applyResumeCancel` (carry-over.ts:756) is the priced path.
- **Why:** committed cost is not booked on the horizon cancel.
- **Fix:** route through the same cancel helper.
- **Evidence:** source-verified.

## F6 [Low] `overdueBumps` never resets

- **Where:** `reorderWorkOrder` (carry-over.ts:482-491) changes priority without touching `overdueBumps`.
- **Why:** a manual priority change cannot restore the bump budget, and the cap is per order lifetime.
- **Fix:** document or reset on manual reorder.
- **Evidence:** source-verified.

## Verified working

- **source-verified** every pause writer stamps day/year, and the TTL ages on absolute run days (machinery-system.ts:526-590; scheduler/index.ts:2354-2374; carry-over.ts:366-385).
- **source-verified** the bump is +1 per Night and stops at `OVERDUE_BUMP_CAP` (7), persisted as `overdueBumps` (scheduler/index.ts:2419-2432; observe.ts:3770).
- **source-verified** the overdue horizon cancels with a notice and anchors `dueYearIndex` across the year boundary (scheduler/index.ts:2383-2416).
- **source-verified** `resumeWorkOrder` runs only after an `autoResumeDecision` resume, and a stale machine must be rebound through the tool's machine argument (scheduler/index.ts:1854-1862; registry/scheduler.ts:1425-1465).
