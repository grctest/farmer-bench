# Findings and fixes

Audit lens: "a failed batch restores every mutable seam that the snapshot
actually captures". Severity-ranked, re-derived from the current tree on
2026-12-29.

---

## F1 — Critical — `invokeBatch` snapshots but never restores (transactional batch rollback is absent)

**Evidence (source).** `src/farmbench/runner/dispatcher.ts#invokeBatch` builds
`const snapshot = snapshotSessionMutable(session)` at line 1849, then loops over
every call and returns the per-call envelopes. There is no call to
`restoreSessionMutable` anywhere in the function or elsewhere in `src/`.

**Live-caller chain.**
`src/farmbench/providers/session.ts:1208` → `invokeBatch`
(`src/farmbench/runner/dispatcher.ts:1806`) → `snapshotSessionMutable` (line
1849) → loop → return. `restoreSessionMutable`
(`src/farmbench/runner/session-snapshot.ts:102`) is imported/re-exported by the
dispatcher barrel (lines 106–111) but never invoked in production.

**Evidence (probe).** `probes/probe-intra-batch-rollback.seed1.out`:
`start_work_order(till)` succeeds, `plant_field` fails with
`VALIDATION_ERROR`, and the work order (`WO-001`) remains. Post-batch state is
not the pre-batch snapshot.

**Impact.** An agent's failed batch is not atomic: partial reservations, money
movements, work orders, field changes and grid mutations persist. This breaks
the guarantee the audit lens and `lat.md/runner-internals.md#Session snapshots
and perturbation` describe.

**Fix.** In `src/farmbench/runner/dispatcher.ts#invokeBatch`, after the loop
detects the first failed envelope, call
`restoreSessionMutable(session, snapshot)` and emit rejection envelopes for the
remaining calls. Concretely, record `let failedIndex: number | undefined` in
the loop; when `result.ok === false && failedIndex === undefined`, set
`failedIndex = index`; after the loop, if `failedIndex !== undefined`, call
restore and replace the results at indexes `>= failedIndex + 1` with a
`SKIPPED_AFTER_FAILURE` envelope (keeping N-in/N-out). Update
`lat.md/runner-internals.md` and `lat.md/tools.md` to agree on the chosen
contract. Add a dispatcher regression test (seed `1`) asserting pre-batch work
orders are restored and the later call did not run.

---

## F2 — High — a mid-batch failing step does not abort or skip later calls

**Evidence (source).** `src/farmbench/runner/dispatcher.ts#invokeBatch` runs
`for (const call of calls) { results.push(await invokeToolInternal(...)); }`
with no branching on `result.ok`. The only early exits are the structural
pre-checks (misplaced `end_phase`/`end_day` → `PHASE_ADVANCEMENT_NOT_FINAL`;
batched certification exam → `VALIDATION_ERROR`), which happen before any call
runs.

**Evidence (probe).** `probes/probe-intra-batch-rollback.seed1.out`:
`batchResults = [OK, VALIDATION_ERROR, OK]`; the call after the failure
(`start_work_order` mulch) executed and created `WO-002`.
`observations.failedStepSkippedLaterCall = false`.

**Impact.** A model that emits a batch with a bad middle call still commits the
later calls; the failed step is feedback, not a transaction boundary.

**Fix.** In `invokeBatch` (same edit as F1), `break` on the first failed
envelope and fill the remaining result slots with rejection envelopes. If
independent-call semantics is intentional, then the audit contract must be
changed instead, but the current code cannot satisfy "abort deterministically
and skip later calls".

---

## F3 — High — `restoreSessionMutable` is a published helper with no live caller

**Evidence (source).** `src/farmbench/runner/session-snapshot.ts:102` is
exported from `session-snapshot.ts` and re-exported by the dispatcher barrel
(`src/farmbench/runner/dispatcher.ts` lines 106–111). The only non-export
references are in `tests/unit/zz-todo-v3-contracts.test.ts` (lines 44–45,
230–255, 1162–1167).

**Evidence (probe).** Directly calling it in
`probes/probe-snapshot-restore.seed1.ts` works (grid and work orders restore),
confirming the helper is functional and simply unused.

**Impact.** Dead rollback surface: a reader of the exported API reasonably
assumes batches are transactional, while the dispatcher never calls it.

**Fix.** Either (a) wire it into `invokeBatch` as described in F1, or (b) remove
it from the dispatcher barrel export and mark it internal if independent-call
semantics is the intended contract. Do not leave a published, documented
transaction helper without a caller.

---

## F4 — Medium — `SessionMutableSnapshot` misses mutable seams that a restore would leak

**Evidence (source).** `SessionMutableSnapshot`
(`src/farmbench/runner/session-snapshot.ts:11`) and `restoreSessionMutable`
(line 102) do not capture or reset:

- `callIdFingerprints` (`ToolSession`, `dispatcher.ts` line 297);
- `harnessErrors` (`dispatcher.ts` line 301);
- `gridWorld.lastStats` (`grid-tick.ts` line 353);
- the module-level pending zone-commit deltas
  (`pendingZoneCommitDeltasByWorld`, `grid-tick.ts` lines 421–423), drained by
  the next grid tick via `drainZoneCommitDeltas` (line 476).

**Evidence (probe).** `probes/probe-snapshot-restore.seed1.out`:
`fingerprintsBeforeRestore = ['cid-1']`, `fingerprintsAfterRestore = ['cid-1']`,
and a later `get_fields` with the same id returns
`VALIDATION_ERROR / CALL_ID_CONFLICT`.

**Impact.** Even after F1 is wired, a rolled-back batch would still reject a
retried `callId` and could still apply a queued zone-commit raster delta on the
next night tick.

**Fix.** Extend `SessionMutableSnapshot`/`snapshotSessionMutable` with
`callIdFingerprints: new Map(session.callIdFingerprints)`,
`harnessErrors: session.harnessErrors.length` (or a bounded copy), and
`gridWorldLastStats`; in `restoreSessionMutable` assign the map, truncate
`harnessErrors`, restore `lastStats` and clear the world-scoped pending deltas
(add a `clearPendingZoneCommitDeltas(world)` in `grid-tick.ts`).

---

## F5 — Medium — no public observability of rollback or restored seams

**Evidence (source).**

- `ToolFailureData` declares `rolledBack?: boolean` and `failedIndex?: number`
  (`src/farmbench/runner/dispatcher.ts` lines 372–373), but neither is ever
  set anywhere in `src/`.
- `get_grid_status` (`src/farmbench/tools/registry/grid.ts` order 1.7) exposes
  a live checksum and persisted `GridTickSnapshot` rows
  (`readLatestGridSnapshots`, `src/farmbench/persistence/grid-snapshots.ts:86`)
  only when a `db`/`runId` is attached; a default `createSession(run)` has no
  persistence, so `snapshotId`/`snapshotLayers` are empty.
- `get_work_orders` exposes the full work-order records (including
  `resumeConditions`), and `get_observation` exposes `pausedReason`,
  `pausedDay`, `pausedDays` and `overdueDays` (`src/farmbench/engine/observe.ts`
  lines 5227–5237), so carry-over fields are visible — but nothing reports that a
  batch rolled back, which call failed, or what grid checksum was restored.

**Impact.** Even if rollback were wired, an agent could not confirm it from any
read or failure receipt; the audit cannot be settled from the public surface.

**Fix.** Populate `rolledBack`/`failedIndex` on the failed receipt in
`invokeBatch` (e.g. `data: { ...result.data, rolledBack: true, failedIndex }`),
and attach a `lastBatchRollback` block to `sessionOperatorTelemetry`
(restored `stateHash`, grid `liveChecksum`, `failedIndex`) so
`get_observation` exposes it. When a run store exists, include the pre-batch
`GridTickSnapshot` id in that block.

---

## F6 — Low — `snapshotSessionMutable` deep-clones the whole grid store on every batch and never uses the clone

**Evidence (source).** `invokeBatch` calls `snapshotSessionMutable` at line
1849 for every batch, including successful ones, and `cloneGridStore` deep-copies
every live `GridFieldEntry`. The only snapshot fields `invokeBatch` reads are
`idempotency`, `roundsUsed`, `run` and `phase` (`snapshotPhaseFor`).

**Impact.** Unnecessary per-round allocation proportional to the grid raster;
the clone only matters if a rollback actually runs.

**Fix.** If rollback is wired, keep the clone only for batches containing
mutating calls (or lazily clone on the first state change). If independent-call
semantics is kept, replace the snapshot with a lightweight pre-batch metadata
capture and drop the grid clone.

---

## F7 — Low — documentation contradicts itself on the batch contract

**Evidence (source).**

- `lat.md/tools.md#Dispatcher sessions`: "There is no batch-level rollback path:
  `restoreSessionMutable` exists but is unused by the dispatcher."
- `lat.md/runner-internals.md#Session snapshots and perturbation`: "Batch
  rollback snapshots every mutable seam" and "`snapshotSessionMutable` and
  `restoreSessionMutable` implement transactional batches."

**Impact.** An agent/operator reading `runner-internals.md` would assume failed
batches are atomic; the prompt's own premise also assumes it.

**Fix.** After deciding the contract (F1), make both documents describe the
implementation, including the monotonic failure-count/locked-call caveat and
the uncaptured seams from F4.

---

## F8 — Low — by-reference `run` capture is unguarded (currently safe)

**Evidence (source + probe).** `snapshot.run === session.run`
(`probe-intra-batch-rollback.seed1.out`); the dispatcher commits replacement run
objects (`dispatcher.ts` lines 1663–1737), so
`probes/probe-snapshot-restore.seed1.out` shows work-order state restoring to
`0` (`workOrderStateRestored: true`). No in-place state write was found on the
dispatcher path, matching `lat.md/design-decisions.md#Immutable state`.

**Impact.** Low today, but a single future in-place mutation would corrupt the
snapshot silently and break both grid and state rollback.

**Fix.** When wiring restore, add a canonical state digest check at
`restoreSessionMutable` (debug or `FARMBENCH_VERIFY_CACHE=1`) and/or deep-freeze
the pre-batch state; add a regression test.

---

## Severity summary

| ID | Severity | Finding |
|---|---|---|
| F1 | Critical | `invokeBatch` never restores the snapshot; transactional batch rollback absent |
| F2 | High | Mid-batch failure does not abort or skip later calls |
| F3 | High | `restoreSessionMutable` has no live caller |
| F4 | Medium | Snapshot/restore misses `callIdFingerprints`, `harnessErrors`, pending zone deltas, `lastStats` |
| F5 | Medium | No public observability of rollback; `rolledBack`/`failedIndex` unused |
| F6 | Low | Grid clone paid every batch, never consumed |
| F7 | Low | `tools.md` and `runner-internals.md` contradict on batch rollback |
| F8 | Low | By-reference `run` snapshot is an unguarded immutability assumption |

