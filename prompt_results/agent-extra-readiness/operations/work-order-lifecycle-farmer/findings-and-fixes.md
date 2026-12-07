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

## F03-2 (Low, source-verified) Terminal status set is duplicated in three places

- File/symbol: `src/farmbench/runner/phase-advance.ts:32-36` (local
  `TERMINAL_WORK_ORDER_STATUSES`), `src/farmbench/engine/observe-views.ts:31`
  (exported set), and the sync comment at
  `src/farmbench/engine/realism/zone-observation.ts:95`.
- Why: three copies of "complete/cancelled/failed" can drift when a status is added, making
  diagnostics or views treat a terminal order as unfinished (or vice versa).
- Exact fix: export one set (e.g. from `scheduler/work-orders.ts` or `observe-views.ts`) and
  import it in `phase-advance.ts` and `zone-observation.ts`.
- Positive regression: a test asserts all three modules reference the same set identity and that
  it equals the statuses with an empty `ALLOWED` row.
- Negative regression: adding a hypothetical terminal status to `WORK_ORDER_STATUSES` without
  updating the table fails the test.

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

## Checked and clear

- `WORK_ORDER_STATUSES` and `WORK_ORDER_OPERATIONS` are the shared authorities
  (`invariants.ts:829-833`, `registry-work-orders.ts:475`).
- Terminal statuses have no outgoing edges (`work-orders.ts:564-566`).
- No bypass of the transition table was found in `scheduler/work-orders.ts`.
