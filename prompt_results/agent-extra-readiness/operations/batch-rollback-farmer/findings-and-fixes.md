# Findings and fixes — batch rollback

Verdict **NOT-READY for the lens**: `invokeBatch` takes a `SessionMutableSnapshot` but never calls
`restoreSessionMutable`, so a failed step does not abort, later calls run, and no seam is rolled back.
The snapshot/restore pair is otherwise complete for the seams it captures, but it has no production
caller and omits several mutable session seams.

**Counts:** High 2 · Medium 3 · Low 2 (7 total).

All findings cite a file/symbol pair with its live-caller chain. No fixed-seed probe was run per the
operator constraint; runtime behavior was not re-probed.

## F1 [High] `invokeBatch` never restores on failure — no batch rollback in the live path

- **Where:** `src/farmbench/runner/dispatcher.ts#invokeBatch` (:1766). It snapshots at :1799 but the
  loop at :1812-1822 pushes every `invokeToolInternal` result without checking `result.ok`, without
  `break`, and without calling restore. `restoreSessionMutable` is only **re-exported** at
  `dispatcher.ts:104-110` (the prior report's "imported at :107" was a re-export, not a call site).
- **Live caller chain:** `src/farmbench/providers/session.ts#runProviderDay:1191` →
  `dispatcher.ts#invokeBatch:1812` → `invokeToolInternal:1814` (failing call returns `{ok:false}`) →
  next iteration still runs → mutations committed. Also `runner/play.ts:227`,
  `season/human-baseline.ts:225`, and public re-export `public/ops-runner.ts:62`.
- **Why:** the failing step's envelope never reaches a restore; early grid/work-order/ledger/transcript
  mutations survive. This is the exact guarantee the lens asks about, and it fails.
- **Fix:** on the first `!result.ok`, call `restoreSessionMutable(session, snapshot)` (after F2),
  stop dispatching later calls, and return the envelopes up to and including the failure with
  `rolledBack: true` and `failedIndex` set (see F3). Keep the monotonic failure-count/locked-call
  merge already implemented at `session-snapshot.ts:122-134`. If independent application is the
  chosen contract instead, remove the transactional claims (F2) and the dead witness fields (F3).
- **Evidence:** source-verified (`dispatcher.ts:1766-1858`, `session-snapshot.ts:102-160`) + grep (no
  `restoreSessionMutable` call in `src/`).

## F2 [High] Design docs give contradictory batch contracts

- **Where:** `lat.md/tools.md:21,23` (working-tree edit) say `invokeBatch` runs calls "independently
  in order" with "no batch-level rollback path" and that `restoreSessionMutable` is "unused by the
  dispatcher". But unchanged `lat.md/tools.md:3` still says tools run "through transactional
  dispatcher sessions", and unchanged `lat.md/runner-internals.md:41-45` still says the pair
  "implement transactional batches", "Batch rollback snapshots every mutable seam", and "a failed
  batch must not erase the strikes". `lat.md/machinery-labor.md:99` cites rollback as the reason exam
  isolation exists, though no rollback exists.
- **Live caller chain:** none — documentation is advisory-only, which the prompt explicitly counts as
  a finding, not a pass.
- **Why:** an agent reading the design docs sees two incompatible contracts and cannot know whether a
  rejected batch is atomic. `git diff -- lat.md/tools.md` confirms the tools.md correction is an
  uncommitted working-tree change; `runner-internals.md:41-45` was not changed.
- **Fix:** align all four docs to one chosen contract. If atomic semantics are intended, restore the
  promised behavior (F1) and keep the transactional wording; if independent semantics are intended,
  delete the transactional wording at `tools.md:3`, `runner-internals.md:41-45` and the exam-rationale
  at `machinery-labor.md:99`, and commit the `tools.md:21,23` edit.
- **Evidence:** source-verified + working-tree (`git diff`) + committed-artifact.

## F3 [Medium] Snapshot omits mutable session seams, including a retry-breaking fingerprint

- **Where:** `src/farmbench/runner/session-snapshot.ts#SessionMutableSnapshot` (:11-35) omits
  `ToolSession.callIdFingerprints` (`dispatcher.ts:294`, written at :1036 before the guard chain),
  `harnessErrors` (:298, appended at `dispatcher.ts:1079` and `providers/session.ts:1210-1213`),
  `lastCommitted` (:302, written at `session-commit.ts:97`), `gridWorld.lastStats`
  (`engine/spatial/grid-tick.ts:1860`) and `snapshotCache` (only nulled at restore :150).
- **Live caller chain:** `providers/session.ts:1191` → `invokeBatch:1799` → `snapshotSessionMutable:67`
  (captures the 20 listed fields, not the above) → a failing call at `:1036` records a fingerprint →
  no restore / partial restore leaves it behind → a retry with the same `callId` and different args
  hits `CALL_ID_CONFLICT` (`dispatcher.ts:1017-1034`).
- **Why:** even a wired restore would be partial; `callIdFingerprints` residue actively blocks retry.
- **Fix:** add `callIdFingerprints: new Map(session.callIdFingerprints)`, `harnessErrors:
  [...session.harnessErrors]`, `lastCommitted: session.lastCommitted` and `gridLastStats` to the
  snapshot interface and restore them, or explicitly declare `harnessErrors` append-only attempt
  evidence and drop the "every mutable seam" claim at `runner-internals.md:45`.
- **Evidence:** source-verified with live-caller chain; no runtime probe.

## F4 [Medium] Rollback witness fields are dead — always `undefined`

- **Where:** `ToolFailureData.rolledBack` and `.failedIndex` at
  `src/farmbench/runner/dispatcher.ts:369-370`. Grep for `rolledBack` in `src/farmbench` finds only this
  declaration; `invokeBatch` never sets them.
- **Live caller chain:** the fields are consumed by the dashboard/protocol —
  `src/_elysia/app/src/sessions/manager.ts:1029-1055` (pass-through),
  `src/_elysia/app/src/protocol.ts:4809`, `src/_astro/src/game/integrity-plan.ts:416` — but the
  producing chain `providers/session.ts:1191` → `invokeBatch:1839-1857` never populates them. A
  gameplay e2e spec (`ux_playwright/specs/testing_prompts/07-dispatcher-phase-stress-farmer.e2e.ts:199`)
  even `test.fail`s expecting them, a stale historical lead.
- **Why:** the agent/operator cannot observe whether a batch rolled back; a metric that cannot change
  a decision is a finding under the prompt's rule.
- **Fix:** set `rolledBack: true` / `failedIndex: i` on the returned envelopes when F1 restores, or
  remove the fields from `ToolFailureData`, `protocol.ts` and `integrity-plan.ts` if rollback is not
  implemented.
- **Evidence:** source-verified (grep only hits the declaration and consumers).

## F5 [Medium] No public read supports a before/after intra-batch comparison

- **Where:** observation/tool surface — no `get_session_state`; `get_grid_status`
  (`tools/registry/grid.ts:138`) exposes `dirtyChunkIds`/`deltaChecksum`/`snapshotId` (:231-251) from
  the **persisted** store, not the in-memory grid a batch mutates; `get_action_capacity`
  (`tools/registry/scheduler.ts:194`, `pausedOrders` :250-264) and `get_work_order_resume` (:1176)
  expose only partial carry-over (`pausedDay`, verdict), not `pausedReason`/`pausedYearIndex`/
  `overdueBumps`/`resumeConditions`/`committedZones`/`zoneProgress`.
- **Live caller chain:** `providers/session.ts#runProviderDay:1191` → `invokeBatch` → results only;
  no session-state read is reachable, so the agent cannot capture the pre/post seam pair the prompt
  requires.
- **Fix:** add a bounded read-only `get_session_state` returning tick, phase, roundsUsed, transcript
  length, persisted watermark, idempotency/lock counts, grid checksum and dirty-chunk count; extend
  `get_work_order_resume` with the full carry-over record.
- **Evidence:** source-verified; no runtime probe.

## F6 [Low] No dispatcher call-count cap; one stale comment claims otherwise

- **Where:** `dispatcher.ts#invokeBatch:1766-1769` has no length check. The 12-call cap lives in
  `src/_elysia/app/src/sessions/manager.ts:418` (and preview :797) plus the protocol turn schema,
  which the corrected `lat.md/tools.md:23` and `lat.md/runner-internals.md:29` now state. Stale
  comment `src/_elysia/app/src/protocol.ts:1017` says the dispatcher matches a `MAX_TOOL_CALLS_PER_ROUND`
  (12) constant that exists nowhere in `src/`.
- **Live caller chain:** the provider path `providers/session.ts:1191` passes the model's emitted calls
  straight to `invokeBatch`, bypassing the session-layer cap.
- **Fix:** correct the `protocol.ts:1017` comment, or add the constant to `runner/limits.ts` and
  enforce it at the top of `invokeBatch` while updating `lat.md/tools.md:23`.
- **Evidence:** source-verified (grep for the constant is empty outside the stale comment).

## F7 [Low] `run` reference has no in-batch mutation guard (partially mitigated since prior audit)

- **Where:** `snapshotSessionMutable` stores `run: session.run` (`session-snapshot.ts:71`) while
  `cloneGridStore` deep-clones the mutable grid (:90). `facade.ts#finalizeRun:88-92` deep-freezes only
  at `createRun`/`restoreRun`, not at batch snapshot; `dispatcher.ts#verifySnapshotCache:571-579` and
  `rawCallIdKey:909` guard derived caches, not `run.state` during a batch.
- **Live caller chain:** `providers/session.ts:1191` → `invokeBatch:1799` → held `run` reference; any
  handler that mutates `run.state` in place would survive a reference restore undetected.
- **Fix:** under `FARMBENCH_VERIFY_CACHE=1`, hash `session.run.state` at snapshot and re-verify at
  restore (throw `CanonicalCacheMutationError` on drift), or deep-freeze the held run for the batch.
- **Evidence:** source-verified + committed-artifact (`lat.md/design-decisions.md#Immutable state:35,37`).

## Resolved since prior audit

Re-ran against current source/docs; prior findings are historical leads only.

- **Prior F1 (docs promised transactional rollback, code did not):** **partially resolved.** Working-tree
  `lat.md/tools.md:21,23` now honestly documents independent application, "no batch-level rollback
  path", and that `restoreSessionMutable` is unused. The underlying behavior did **not** change and the
  docs are now internally inconsistent (F2), so the lens verdict is unchanged.
- **Prior F2 (snapshot omits mutable seams):** **not resolved**; confirmed still omitted, plus
  `gridWorld.lastStats` identified (now F3).
- **Prior F3 (no batch cap although doc claimed a 12-call dispatcher cap):** **resolved.**
  `tools.md:23` now places the cap at the session layer and `runner-internals.md:29` says a round's call
  count is not capped. Residual stale comment becomes F6 (Low).
- **Prior F4 (no mutation guard on held `run`):** **partially resolved.** `FARMBENCH_VERIFY_CACHE=1`
  deep-freeze in `finalizeRun`, `verifySnapshotCache`, tool-name hash verification and `rawCallIdKey`
  are present; residual in-batch risk becomes F7 (Low).
- **Prior F5 (no rollback observability):** **not resolved**; no session-state read, and the
  `rolledBack`/`failedIndex` fields are dead (F4 + F5).
- **Prior claim "restoreSessionMutable imported at dispatcher.ts:107":** **corrected** — it is a barrel
  re-export at :104-110, not an import for local use; still no production call site.

## Verified working (not findings)

- **source-verified** `cloneGridStore` deep-clones rasters, dirty bits, thermal arrays and zone caches
  (`session-snapshot.ts:38-63`); `restoreSessionMutable` restores all captured seams, keeps strikes
  monotonic, truncates the store to the checkpoint and clears the rollup cache (:102-160).
- **source-verified** `invokeBatch` ordering, misplaced-clock rejection and certification-exam
  isolation (`dispatcher.ts:1770-1798`); per-call envelopes and single round charge (:1808-1857).
- **committed-artifact** a direct snapshot → mutate → restore unit test exists
  (`tests/unit/zz-todo-v3-contracts.test.ts:230-255`); not run here.
