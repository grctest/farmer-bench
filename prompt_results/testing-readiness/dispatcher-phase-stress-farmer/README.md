# Dispatcher / phase-budget stress farmer - testing-readiness record

Prompt: `prompts/testing_prompts/07-dispatcher-phase-stress-farmer.md` (file 7 of 15).

## Scenario

- Fixed seed `1`; re-run against the current refactored tree.
- Drive: `createSession(run)` then `invokeTool` / `invokeBatch` from `src/farmbench/runner/dispatcher.ts`, plus the public `play` CLI for cross-checks.
- Stress intents: saturate the round budget, mutate at Night, trigger the 3-strike lock, reuse `callId`s, submit failing batches, parse excessive sleep, inspect result codes and telemetry.
- Evidence labels this run: `runtime-probed` (most of the above), `source-verified (file:line)`, `historical`.

## Documents

| Document | Covers |
|---|---|
| [phase-budgets-and-night.md](phase-budgets-and-night.md) | per-phase budgets, auto-close, Night gates (including dry-run), bankruptcy gate, 3-strike lock and telemetry |
| [idempotency-batches-sleep-commits.md](idempotency-batches-sleep-commits.md) | callId idempotency, batch semantics, sleep/end-day bounds, result-code mapping, phase commits |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings with exact fixes |
| [verification.md](verification.md) | probes executed, what was not exercised |

## Overall verdict

**Technically: guarded, with documentation and telemetry sharp edges.** The round-budget counter, phase gate, content-addressed idempotency, conflict detection, batch guards, sleep parser, end-day cascade bounds and result-code mapping all behaved as documented under direct probing. Three low-severity issues remain: Night dry-run previews are rejected even though the docs promise them; the phase-lock telemetry reports `failureCount: 2` for a lock earned by a third failure; and the `raw-call-id:` idempotency entries are written but never read.

**Economically:** not a production strategy; the question is whether a saturated agent still makes progress. The guards do not corrupt state (a locked or rejected call leaves state unchanged and every dispatched phase commits), so heavy use degrades into bounded rejections rather than a dead end. No full scored year was run.

Resolved from the previous report: the batch "transactional rollback" mismatch and the "12-call round cap" mismatch are now both documented correctly (no batch-level rollback; the 12-call cap is a dashboard/session limit, not an `invokeBatch` limit), so they are not re-reported.
