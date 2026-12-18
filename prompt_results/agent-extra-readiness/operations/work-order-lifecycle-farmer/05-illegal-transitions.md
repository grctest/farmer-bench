# Stage 5 — Illegal transitions

**Question:** are off-list transitions refused as domain errors rather than crashes?

## What works (source-verified)

The suspected seam was traced end to end:

- `work-orders.ts#assertTransition` (:1825–1831) throws `FarmBenchError('LIMIT_REACHED', 'invalid work order transition: …')`.
- `src/farmbench/tools/tool-codes.ts#classifyToolError` (:1017–1030) keeps a `FarmBenchError`'s code with `harness: false` (:1025–1026); only unexpected throws (`TypeError`/`RangeError`) become `HARNESS_ERROR` with `harness: true` (:1030).
- `src/farmbench/runner/dispatcher.ts#invokeToolCore` catch (:1555–1574) calls `classifyToolError`, records a harness error only when `classified.harness` (:1559–1561), and returns a rejected envelope with the classified code.

**Reachable live path:** `pause_work_order` on a non-active order (`registry/scheduler.ts:487` calls `pauseWorkOrder` with no pre-guard) and `cancel_work_order` on a terminal order (`:533` calls `cancelWorkOrder` with no pre-guard) → `assertTransition` throws `FarmBenchError` → dispatcher returns a clean domain rejection (`harness: false`), **not** a harness fault. `resume_work_order` on a non-paused order is refused even earlier with `VALIDATION_ERROR` (`registry/scheduler.ts:1338–1344`). `activate_work_order`'s internal guard throws are caught and converted to `VALIDATION_ERROR` (`registry-work-order-activation.ts:1162–1170`). So the prompt's suspicion — that a reachable illegal lifecycle call escapes as `HARNESS_ERROR` — is **not reproduced** on the current public tool surface.

## What is broken / missing

1. **Wrong domain code (F3).** `LIMIT_REACHED` maps to `ERROR_MESSAGES.LIMIT_REACHED = 'A configured action limit has been reached.'` (`core/errors.ts:82`). An off-list status transition is not a capacity/config limit, so an agent may "recover" by changing resources/priority rather than correcting the verb. It is a registered, known code (`tool-codes.ts:76/313`, `isKnownToolCode`), so the wire stays valid — only the semantics are wrong.
2. **Latent harness-fault guards (F4).** Neighbouring guards still throw `TypeError`: `completeWorkOrder` below 100% (work-orders.ts:1531), `resumeWorkOrder` on a non-paused status or null machine (:847, :850), `advanceWorkOrder` on a non-active status (:1160), `activateWorkOrder` with a failing capability verdict (:755, :759), `commitZone` on an incomplete zone (:1385). In current code each is shielded on public paths (`isPaused` at registry/scheduler.ts:1338; bound machine check at :1422–1429; fresh full-progress orders in the verify path at :846–900; engine-only callers of advance/commitZone), but any new tool caller that omits a guard turns an agent mistake into `HARNESS_ERROR` with `harness: true`, failing the attempt.

## How to fix

- Introduce a dedicated domain code, e.g. `INVALID_WORK_ORDER_TRANSITION`, in `core/errors.ts#ERROR_CODES`/`ERROR_MESSAGES` and register it in `tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` / `DOMAIN_REJECTION_CODES`; throw it from `assertTransition`.
- Convert the five `TypeError` guards listed above to `FarmBenchError` with that code (or `VALIDATION_ERROR`), matching the error-model convention documented in `lat.md/error-model.md` ("callers branch on `code`, never on message text").

**Evidence:** source-verified (work-orders.ts:1825/1531/847/850/1160/755/759/1385; tool-codes.ts:1017/1025/1030; dispatcher.ts:1555–1574; registry/scheduler.ts:487/533/846/1338/1422; registry-work-order-activation.ts:1162). No runtime probe.
