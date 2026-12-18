# Stage 4 — Failure trigger

Question: does a mid-batch failing step abort deterministically and skip later calls?

## Verdict

**No.** A failing step is a normal rejected envelope; the loop continues and the failure is not used
to restore anything.

## What works

- **source-verified** failures are deterministic, typed envelopes: `rejectedToolEnvelope`
  (`dispatcher.ts:763`) and the guard chain in `invokeToolCore` (:1084-1462) return
  `{ ok:false, code, data }` rather than throwing, so a replay of the same seed/calls produces the same
  sequence. A thrown handler fault is classified to `HARNESS_ERROR` and retained in
  `session.harnessErrors` (:1079), also deterministically.
- **source-verified** the failure's envelope carries `stateHashBefore`/`navCentsBefore` when the
  rejected call left state unchanged (`invokeToolInternal:988-993`), so the agent can see a no-op
  refusal on the wire.
- **source-verified** `isCertificationExamCall` isolation (:1756-1763) and the misplaced-clock check
  (:1770-1784) do short-circuit the whole batch *before* any call runs — but these are pre-flight
  validation, not failure-trigger rollback.

## Gaps

- **The loop never inspects `result.ok`.** `dispatcher.ts#invokeBatch:1812-1822` pushes each result and
  continues; there is no `break`, no `restoreSessionMutable`, and no `failedIndex`/`rolledBack` marker.
  Live caller chain: `providers/session.ts:1191` → `invokeBatch:1812` → `invokeToolInternal` (failing
  call returns `{ok:false}`) → next iteration still runs.
- A later call can therefore act on the side effects of an earlier failed or successful call — e.g. a
  failing `activate_work_order` with a fee/cooldown followed by another order that consumes the newly
  reserved machine — and the partial effects are committed as-is. `lat.md/machinery-labor.md:99`
  justifies exam isolation by saying "batch rollback cannot erase those consequences", but there is
  no batch rollback to erase them; the actual reason is per-call atomicity.
- **Resolved-then-diverged docs:** the prior audit's `lat.md/tools.md` promised rollback "on the first
  failure so a rejected batch leaves no phantom phase". The working tree now says the opposite
  (`tools.md:23`, "one rejection never discards the others' effects", "no batch-level rollback path").
  Meanwhile `lat.md/tools.md:3` and `lat.md/runner-internals.md:41-45` still promise transactional
  batches. An agent reading the docs gets two incompatible contracts.

## Fix

- Decide the contract. For this lens the intended one is atomic rollback: on the first `!result.ok`,
  call `restoreSessionMutable(session, snapshot)` (after extending the snapshot per stage 2), stop
  dispatching later calls, and return the envelopes up to and including the failure with
  `rolledBack: true` and `failedIndex` set on the rolled-back rows. Keep failure counts and locked
  calls monotonic (already implemented in `restoreSessionMutable:122-134`).
- If the independent-application semantics are kept deliberately, delete the transactional claims at
  `lat.md/tools.md:3` and `lat.md/runner-internals.md:41-45`, delete the dead `rolledBack`/`failedIndex`
  fields, and stop describing `restoreSessionMutable` as implementing transactional batches.

## Evidence

source-verified (`dispatcher.ts:1812-1822`), working-tree (`lat.md/tools.md:21,23`), historical
(prior report + stale `lat.md/.cache` copy of old tools.md). No runtime probe.
