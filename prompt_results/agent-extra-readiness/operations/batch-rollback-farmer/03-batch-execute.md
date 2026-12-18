# Stage 3 — Batch execute

Question: does `invokeBatch` apply each step through the tool path in order?

## What works

- **source-verified** `dispatcher.ts#invokeBatch` (:1766-1858) first rejects a misplaced
  `end_phase`/`end_day` (`PHASE_ADVANCEMENT_NOT_FINAL`, :1770-1784) and isolates certification exams
  when `calls.length > 1` (`VALIDATION_ERROR`/`isolatedCallRequired`, :1785-1798), then snapshots
  (:1799), computes pre-cached idempotency keys (:1802-1806), and loops the calls in array order:
  `await invokeToolInternal(session, call.name, call.args, call.callId, false)` (:1812-1822).
- **source-verified** `invokeToolInternal` (:973-994) → `invokeToolDispatch` (:997-1071) →
  `invokeToolCore` re-enters the full admission/guard/validation/handler chain for every step, so an
  earlier reservation is visible to later calls. The inline comment at :1809-1811 documents exactly
  this independence.
- **source-verified** results preserve one envelope per call with per-call dedupe metadata (:1838-1857);
  the round budget is charged once per batch when at least one call is uncached (:1823-1834), and
  phase closure is handled once after the loop (:1835-1837).
- **source-verified** live callers: `providers/session.ts#runProviderDay:1191` (one batch per provider
  day from the model's emitted calls), `runner/play.ts:227`, `season/human-baseline.ts:225` (one batch
  per curriculum call), and the public re-export `public/ops-runner.ts:62`.

## Gaps

- **No call-count cap inside `invokeBatch`** (`dispatcher.ts:1766-1769` has no length check). The
  12-call limit exists only at the session/dashboard layer (`src/_elysia/app/src/sessions/manager.ts:418`,
  also `manager.ts:797` for previews) and in the protocol turn schema, exactly as the corrected
  `lat.md/tools.md:23` now says, and `lat.md/runner-internals.md:29` says a round's call count is not
  capped. Stale comment `src/_elysia/app/src/protocol.ts:1017` still claims the dispatcher matches a
  12-call `MAX_TOOL_CALLS_PER_ROUND`; that constant exists nowhere in `src/`.
- Because the loop never breaks, a batch can be indefinitely long on the provider path and each step
  charges state and transcript work; the farm's crew/cash/storage budgets bound *what succeeds*, not
  *how many calls are admitted*.

## Fix

- Correct the stale `protocol.ts:1017` comment to say the cap is session-layer, or add an explicit
  `if (calls.length > MAX_TOOL_CALLS_PER_ROUND)` guard at the top of `invokeBatch` and define the
  constant in `runner/limits.ts`. Do not silently add a cap without updating `lat.md/tools.md:23`.

## Evidence

source-verified; no runtime probe.
