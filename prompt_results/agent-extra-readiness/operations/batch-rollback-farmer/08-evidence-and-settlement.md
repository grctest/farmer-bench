# 08 — Evidence and settlement

## Question
Does the same `--seed 1` session show rollback holding in state before vs. after a failed batch?

## Persona framing
AI agent driving an intra-batch probe from one `--seed 1` session: capture state, submit `invokeBatch` with early mutations and a later failing step, compare same-session state immediately before and after.

## Probes executed in this run
- **runtime-probed:** `/workspace/.bun/bin/bun /tmp/opencode/probe-batch019b.ts` — `createRun({seed:'1'})` → `createSession` → `invokeBatch([{name:'borrow_operating_line',args:{amountCents:5000}}, {name:'definitely_not_a_tool',args:{x:1}}, {name:'borrow_operating_line',args:{amountCents:7777}}])` → codes `VALIDATION_ERROR, UNKNOWN_TOOL`; third call skipped; `get_finance` state hash identical before/after (`liveHashSameAfterFailedBatch: true`).
- **runtime-probed:** `/workspace/.bun/bin/bun /tmp/opencode/probe-batch019.ts` — `get_grid_status` and `get_action_capacity` advertised on the public surface; dry-run preview left live state unchanged.

## Settlement summary
The captured seams (state via run identity swap, grid via deep clone, idempotency/transcript via truncation, persistence via checkpoint) are restored in the exercised intra-batch case. Not proven for every handler or for in-place nested `run.state` mutation. Comparison is intra-session, not a fresh-run byte-for-byte comparison.

## What remains unverified
No live model provider was invoked. No grid-mutating batch probe was run. Where a stage lists no probe, it is source-verified only.
