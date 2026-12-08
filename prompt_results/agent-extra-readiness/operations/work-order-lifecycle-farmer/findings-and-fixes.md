# Findings and fixes: work-order lifecycle

Ranked by severity. All findings are source-verified; runtime is **not re-probed** (no
dispatcher probe authorized).

## F03-1 (Medium, source-verified) Sub-100% completion throws a raw `TypeError` classified as a harness fault

- File/symbol: `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder`
  (`work-orders.ts:1437-1450`, throw at `1439`); classification
  `src/farmbench/tools/tool-codes.ts#classifyToolError` (`tool-codes.ts:942-955`).
- Why: `completeWorkOrder` throws `TypeError('cannot complete a work order below 100%')`. The
  boundary classifies any non-`FarmBenchError` `TypeError` as `HARNESS_ERROR` with
  `harness: true` (`tool-codes.ts:953-955`). An agent-triggerable premature completion is thus
  scored as a programming fault, pollutes harness-error telemetry, and fails the attempt,
  instead of returning a clean domain refusal. `WORK_ORDER_NOT_COMPLETE` already exists as a
  registered code (`tool-codes.ts:47`).
- Exact fix: replace the throw with
  `throw new FarmBenchError('WORK_ORDER_NOT_COMPLETE', 'cannot complete a work order below 100%', { progressPct: order.progressPct });`
  (or return a `{ state, code: 'WORK_ORDER_NOT_COMPLETE' }` result at call sites that can
  return). Add `WORK_ORDER_NOT_COMPLETE` to `DOMAIN_REJECTION_CODES` if not already classified.
- Positive regression: call the completion path on an order at 50% → envelope `ok: false`,
  `code: 'WORK_ORDER_NOT_COMPLETE'`, `harness` absent, state unchanged.
- Negative regression: an order at 100% still completes once and releases machine/operator; a
  second call is an idempotent no-op (`work-orders.ts:1441`).
- Re-verified: `completeWorkOrder` still throws raw `TypeError` at `work-orders.ts:1439`, and
  `classifyToolError` still maps a non-`FarmBenchError` to `HARNESS_ERROR`/`harness: true`
  (`tool-codes.ts:942-955`) (source-verified).
- Fix assessment: Valid as written. `WORK_ORDER_NOT_COMPLETE` is registered (`tool-codes.ts:47`)
  but is **not** in `DOMAIN_REJECTION_CODES` (`tool-codes.ts:669-838`); the returned-code path at
  `scheduler.ts:660` still classifies as `rejected` via `isKnownToolCode`
  (`registry-types.ts:433-439`), so adding it to the domain list is consistency, not a behaviour
  change. A thrown `FarmBenchError` keeps its code regardless.

## F03-2 (Low -> Low, scope corrected) Terminal status set is duplicated in four places

- File/symbol: `src/farmbench/runner/phase-advance.ts:32-36` (local
  `TERMINAL_WORK_ORDER_STATUSES`), `src/farmbench/engine/observe-views.ts:31`
  (exported set), `src/farmbench/engine/scheduler/work-orders.ts:1516-1520`
  (private `TERMINAL_ORDER_STATUSES`), and the inline status checks plus sync comment at
  `src/farmbench/engine/realism/zone-observation.ts:95-102`.
- Why: four copies of "complete/cancelled/failed" can drift when a status is added, making
  diagnostics or views treat a terminal order as unfinished (or vice versa).
- Exact fix: export one set (e.g. from `scheduler/work-orders.ts` or `observe-views.ts`) and
  import it in `phase-advance.ts`, `work-orders.ts` and `zone-observation.ts`.
- Positive regression: a test asserts all four modules reference the same set identity and that
  it equals the statuses with an empty `ALLOWED` row.
- Negative regression: adding a hypothetical terminal status to `WORK_ORDER_STATUSES` without
  updating the table fails the test.
- Re-verified: the original three sites still exist and a fourth set lives at
  `work-orders.ts:1516-1520` (`TERMINAL_ORDER_STATUSES`, used by `isOverdue`) (source-verified).
  Severity stays Low.

## F03-3 (Low, source-verified) Stale assumption: the invalid-transition seam is no longer `TypeError`

- File/symbol: `src/farmbench/engine/scheduler/work-orders.ts#assertTransition`
  (`work-orders.ts:1717-1724`).
- Why: the prompt expected `assertTransition` to throw `TypeError` and be misclassified. Current
  code throws `FarmBenchError('LIMIT_REACHED', ...)`, which classifies as a domain error. The
  real remaining raw-`TypeError` seam moved to `completeWorkOrder` (F03-1). Leaving the old
  assumption in place sends a fixer to the wrong symbol.
- Exact fix: update the audit/design note to point at `completeWorkOrder`; optionally give
  invalid transitions a dedicated code instead of the generic `LIMIT_REACHED`.
- Positive regression: illegal transition returns a `rejected` envelope with a domain code and
  no `harness` flag.
- Negative regression: a genuinely unexpected `TypeError` in a handler still classifies as
  `HARNESS_ERROR`.
- Re-verified: `assertTransition` still throws `FarmBenchError('LIMIT_REACHED', ...)`
  (`work-orders.ts:1717-1724`), classified with `harness: false` (`tool-codes.ts:950-951`)
  (source-verified).
- Fix assessment: Valid as written; the doc note is the only stale artifact.

## Checked and clear

- `WORK_ORDER_STATUSES` and `WORK_ORDER_OPERATIONS` are the shared authorities
  (`invariants.ts:829-833`, `registry-work-orders.ts:475`).
- Terminal statuses have no outgoing edges (`work-orders.ts:564-566`).
- No bypass of the transition table was found in `scheduler/work-orders.ts`.

---

## New findings (enhancement pass)

## NEW-01 - Three tool paths write `status: 'complete'` directly, bypassing `completeWorkOrder`
- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder` (`:2402-2415`); `src/farmbench/tools/registry/infrastructure.ts#repair_tile` (`:1008-1032`); `src/farmbench/engine/animal-enterprises.ts` (`:1376-1378`).
- **Why:** Each site spreads the order and overwrites `status: 'complete'` (winterise also forces `progressPct: 100`) instead of calling `completeWorkOrder`. `assertTransition` is never consulted, so an order can jump from `proposed`/`queued`/`paused_*` straight to `complete` - an edge `ALLOWED` forbids - and `lastMachineId` is not stamped for the machinery settlement tick. The repair_tile path completes any non-terminal `repair_tile` order on the field even at 0% progress, and the fish-harvest path leaves `progressPct` at its old value while marking the order complete. `assertWorkOrders` (`state/invariants.ts:827-883`) does not check complete-implies-100, so the invariant sweep cannot catch it.
- **Exact fix:** Route all three through `completeWorkOrder` (advance to 100% first where the work was really done), or add a single `forceCompleteWorkOrder(order, reason)` in `scheduler/work-orders.ts` that asserts the transition, releases bindings, stamps `lastMachineId`, and sets `progressPct` consistently. Delete the ad-hoc spreads.
- **Regression scenario (positive):** calling `winterise_irrigation` without machine/operator leaves the order at `complete` only through the shared helper, with `progressPct: 100` and no bound machine/operator.
- **Regression scenario (negative):** a `repair_tile` order already `cancelled` on the same field is not resurrected to `complete` by a later repair; a second completion is an idempotent no-op.

## Enhancement pass summary
- F03-1: Confirmed (Medium). Fix valid; the domain-list addition is consistency only.
- F03-2: Corrected - four terminal-set copies (added `work-orders.ts:1516-1520`), severity unchanged (Low).
- F03-3: Confirmed (Low). Fix valid.
- NEW-01: New (Medium) - direct terminal writes bypassing `completeWorkOrder`.
- Totals: 2 confirmed, 1 corrected, 0 invalidated, 1 new. Verdict unchanged: Partially functional.
