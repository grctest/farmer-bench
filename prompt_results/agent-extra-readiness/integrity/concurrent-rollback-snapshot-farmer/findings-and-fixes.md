# Findings and fixes

Severity scale used here:

- **Critical** — can change scored results or break determinism in a supported run.
- **High** — violates a documented integrity contract, or corrupts session/durable
  state in a reachable configuration.
- **Medium** — incomplete seam coverage that bites once the rollback path is
  wired, or in a narrow configuration.
- **Low** — telemetry, aliasing hygiene or documentation.

Counts: **Critical 1 · High 5 · Medium 5 · Low 5**.

---

## CR-1 — Zone-commit raster deltas are process-global, cross-session and never rolled back

**Severity:** Critical · **Stage:** 4 (grid and cache) · **Status:** live bug today

**Evidence chain**

`writeZonePlots` (`src/farmbench/engine/crop-zone-commit.ts:1608-1634`) →
`queueZoneRasterDeltas` (`1565-1605`) → `queueZoneCommitDelta(delta)` **without a
scope** (`1590`, `1599`) → module-global `pendingZoneCommitDeltas`
(`src/farmbench/engine/spatial/grid-tick.ts:414`, `425-441`) → every grid tick
drains it by field id only: `drainZoneCommitDeltas(field.id, options.world, seed)`
(`470-490`, called at `1697` and `1818`) → `applyZoneCommitDeltas` (`506-511`).

`pendingZoneCommitDeltasBySeed` (`grid-tick.ts:419-422`) has no producer;
`pendingZoneCommitDeltasByWorld` is never written by the production producer.
`restoreSessionMutable` (`src/farmbench/runner/session-snapshot.ts:102-160`)
restores the grid store but never clears the pending deltas.

**Impact**

- Two attempts in one process (`orchestrateSeason` runs workers concurrently,
  `src/farmbench/season/orchestration.ts:386-462`; cap 32 in
  `src/farmbench/runner/limits.ts:32`) share field ids (`F-001`,
  `src/farmbench/engine/scenario.ts:708`). Attempt B's tick can consume attempt
  A's queued soil/spray delta: the raster change lands in the wrong run, and
  which run gets it depends on interleaving, so identical seeds diverge.
- A delta left at run end is applied to the next run in the same process.
- A rolled-back zone commit still lands on the next tick.

**Fix**

1. Thread the session's `gridWorld` into `writeZonePlots` and call
   `queueZoneCommitDelta(delta, gridWorld)` at both sites
   (`crop-zone-commit.ts:1590,1599`). The tool context already carries
   `gridWorld` (`src/farmbench/runner/dispatcher.ts:1537-1554`).
2. Export `clearPendingZoneCommitDeltas(world)` from `grid-tick.ts` and call it
   from `restoreSessionMutable` after the store swap.
3. Delete `pendingZoneCommitDeltasBySeed` or give it a real producer.
4. Add a test that queues a delta in world A and proves world B's tick does not
   consume it.

---

## HI-1 — `invokeBatch` snapshots but never rolls back; `restoreSessionMutable` is dead in production

**Severity:** High · **Stage:** 1, 2 · **Status:** contract gap

**Evidence chain**

`invokeBatch` (`src/farmbench/runner/dispatcher.ts:1766-1858`) calls
`snapshotSessionMutable(session)` at `1799`, then runs the calls at `1812-1822`
with no `try/catch`, no `restoreSessionMutable`, and no `finally`. A thrown call
(phase-advance guard, `commitSessionPhase` SQL error, ledger
"changed after commit") aborts the rest of the batch with earlier calls applied.
The provider loop catches it and only appends a harness fault
(`src/farmbench/providers/session.ts:1209-1226`).

Whole-repository references to `restoreSessionMutable`:
`src/farmbench/runner/session-snapshot.ts:102` (declaration),
`src/farmbench/runner/dispatcher.ts:107` (re-export),
`tests/unit/zz-todo-v3-contracts.test.ts:255` (only caller).
`src/farmbench/public/ops-runner.ts:54-67` does not export it.

`ToolFailureData.rolledBack`/`failedIndex` (`dispatcher.ts:369-370`) are never
assigned in `src/farmbench`, while `src/_elysia/app/src/sessions/manager.ts:1029,1055`
and `src/_astro/src/game/integrity-plan.ts:416-420,513-526` (plus
`outcome-banner.tsx`, `journal-panel.tsx`, `integrity-desk.tsx`,
`action-dialog.tsx`, `protocol.ts:4809`) display them.

**Impact**

The documented "transactional batch" contract
(`lat.md/runner-internals.md#Session snapshots and perturbation`) is not
implemented; `lat.md/tools.md#Dispatcher sessions` says so explicitly, and
`lat.md/machinery-labor.md:99` assumes the opposite. An external harness cannot
obtain a rollback either. The dashboard's rollback witness is permanently empty.

**Fix**

- In `invokeBatch`, wrap `1812-1822` (and the round/phase closing at `1823-1837`)
  in `try { ... } catch (error) { restoreSessionMutable(session, snapshot); throw error; }`
  and attach `{ rolledBack: true, failedIndex }` to the failure payload.
- Export `snapshotSessionMutable`, `restoreSessionMutable`, `SessionMutableSnapshot`,
  `SessionPersistence`, `SessionOptions` and `BatchCall` from
  `src/farmbench/public/ops-runner.ts`, then regenerate
  `src/farmbench/api-manifest.json`.
- Reconcile `lat.md/runner-internals.md:41-45`, `lat.md/tools.md:21` and
  `lat.md/machinery-labor.md:99`.

---

## HI-2 — Transcript restore by length loses lines or creates holes after a trim

**Severity:** High · **Stage:** 2, 5 · **Status:** latent corruption once restore is used

**Evidence chain**

Two trims exist:

- persisted sessions: `commitSessionPhase`
  (`src/farmbench/runner/session-commit.ts:77-110`) sets
  `persistedTranscriptLength = transcript.length` (`101`), then on
  `length > MAX_TRANSCRIPT_ENTRIES` splices the front (`102-109`), with
  `MAX_TRANSCRIPT_ENTRIES = 5_000` (`src/farmbench/runner/limits.ts:17`);
- non-persisted sessions: `recordTranscriptEntry`
  (`src/farmbench/runner/dispatcher-transcript.ts:101-115`) splices the front at
  the same cap.

A batch can trigger both: `end_phase`/`end_day` are legal as the last batch call
(`dispatcher.ts:1770-1784`) and reach `commitSessionPhase` through
`advanceSessionPhase` (`src/farmbench/runner/phase-advance.ts:162-174`,
`204-225`); `closePhaseAtRoundLimit` commits after the loop
(`dispatcher.ts:1835-1837`).

Restore only restores a number:
`session.transcript.length = snapshot.transcriptLength`
(`src/farmbench/runner/session-snapshot.ts:136`) and
`persistedTranscriptLength = min(snapshot.persistedTranscriptLength, snapshot.transcriptLength)`
(`137-140`).

**Impact**

- If the live array is shorter than the snapshot length, setting `.length`
  extends it with holes; `sessionOperatorTelemetry` iterates the array
  (`dispatcher.ts:616-624`) and dereferences `entry.toolCalls`, throwing on the
  first hole. `appendTranscriptEntriesImpl`
  (`src/farmbench/persistence/run-store.ts:1114-1136`) would also read
  `entry.tick` from holes.
- If a front trim happened and the length happens to match, the assignment is a
  silent no-op and the transcript keeps the *wrong* window of entries: the
  pre-batch lines are gone and post-batch lines remain. The prompt's "no lost or
  duplicated transcript lines" assertion fails without any error.

**Fix**

Capture the tail itself, not just its length:
`transcriptTail: session.transcript.slice(session.persistedTranscriptLength)` plus
`persistedTranscriptLength` and `transcriptLength`; on restore, truncate to
`persistedTranscriptLength`, then `splice` the captured tail back. Alternatively
forbid phase-advancing calls inside a rollback scope and assert
`transcript.length >= persistedTranscriptLength` and content equality before
assigning. Add a test with `MAX_TRANSCRIPT_ENTRIES + n` entries.

---

## HI-3 — Ledger/event rows survive `truncateRunAfter` while `nextPostingSequence` is restored

**Severity:** High · **Stage:** 2, 5 · **Status:** latent durable-store corruption

**Evidence chain**

`restoreSessionMutable` assigns `session.run = snapshot.run`
(`src/farmbench/runner/session-snapshot.ts:106`), which restores
`ledger.nextPostingSequence` and the journal (`src/farmbench/engine/ledger.ts:53-54`,
`215-263`). It then calls `truncateRunAfter` (`session-snapshot.ts:151-159`) →
`truncateRunAfterImpl` (`src/farmbench/persistence/run-store.ts:1173-1219`), which
deletes day logs, state snapshots, tasks, memory, grid rows and transcript rows,
and resets append watermarks (`1198-1210`) — but **not** `ledger` or `events` rows
(the interface documents this at `run-store.ts:158-163`).

On the next commit, `persistLedgerAndEvents`
(`src/farmbench/persistence/snapshot-storage.ts:142-230`) rescans from the reset
watermark and inserts with `ON CONFLICT (run_id, posting_id) DO NOTHING`
(`164-177`). A reused posting id with a different payload hits the equality guard
and throws `ledger posting <id> changed after commit` (`190-201`; events
`209-220`). `postLedgerEntry` reuses the rewound sequence because it only checks
the *restored* journal (`ledger.ts:231-241`).

**Impact**

After a rollback, the very next ledger posting that reuses a rolled-back id with
different content throws at commit time (harness error), and until then the store
holds ledger/event rows that the restored state does not contain. This
contradicts `lat.md/finance.md:15` ("a monotonic `POST-` sequence that survives
rollback/replay") and the retention rationale in `lat.md/persistence.md:17`.

**Fix**

Choose one policy and enforce it:

- keep `nextPostingSequence` monotonic across restore (add it to the monotonic
  merge, like `failureCounts`), so retained rows are never contradicted; or
- delete rolled-back ledger/event rows in `truncateRunAfterImpl` by
  `tick > checkpoint tick` / id watermark, inside the same transaction, and then
  restore the sequence normally.

Either way, add a test that rolls back a posting and posts a different entry.

---

## HI-4 — `callIdFingerprints` is a mutable session seam missing from the snapshot

**Severity:** High · **Stage:** 2 · **Status:** rollback leak

**Evidence chain**

Declared at `src/farmbench/runner/dispatcher.ts:294`; written at `1036`; checked
*before* idempotency at `1012-1033` (conflict returns `CALL_ID_CONFLICT` with
`chargeRound: false`); cleared only at phase boundaries (`827`, `1507`, `1663`,
`1690`). `SessionMutableSnapshot` (`session-snapshot.ts:11-35`) has no such
field, and `restoreSessionMutable` (`102-160`) never touches it.

**Impact**

After a rollback, retrying the same call id with corrected arguments is refused
as a conflict even though the first call was rolled back and no envelope is
cached. This is precisely the "agent corrects its own failed call" path the
idempotency design is supposed to allow.

**Fix**

Add `callIdFingerprints: new Map(session.callIdFingerprints)` to
`sessionSnapshotMutable` and
`session.callIdFingerprints = snapshot.callIdFingerprints` to
`restoreSessionMutable`; or clear the map on restore (exact replays are still
protected by the content-addressed idempotency key).

---

## HI-5 — Two sessions on one run share a single checkpoint; one session's restore deletes the other's rows

**Severity:** High · **Stage:** 2, 3 (concurrency) · **Status:** persona-level gap

**Evidence chain**

`checkpointRunImpl` (`src/farmbench/persistence/run-store.ts:1139-1170`) takes
`MAX(id)` per table for the whole `runId`, with no session/owner column.
`truncateRunAfterImpl` (`1173-1219`) deletes every row for that run past the
checkpoint. `commitSessionPhase`
(`src/farmbench/runner/session-commit.ts:55-68,86-109`) keeps only the session's
own `lastCommitted` watermarks and merges them with `Math.max`; it never reads
the store's current maximum, so session A's later commits are invisible to
session B's checkpoint. `createSession` accepts any `SessionPersistence`
(`dispatcher.ts:230-236,409-507`), so two sessions *can* share one store handle
in process; managed runs are protected only by the run-directory lock
(`src/farmbench/persistence/run-directory.ts:237-262`).

**Impact**

If the contended persona is exercised, restoring session B truncates session A's
committed day logs, snapshots, tasks, memory, grid rows and transcript entries;
A's `lastCommitted` then points at deleted rows, and the next `Math.max` merge
keeps that stale high watermark instead of detecting the divergence.

**Fix**

Make ownership explicit: add an `owner`/session token to committed rows and
scope `checkpointRun`/`truncateRunAfter` to it, or refuse a second `createSession`
on the same `runId` inside `SessionPersistence` (assert a single owner). Replace
the `Math.max` merge with a check that the store's maximum is not beyond this
session's watermark and fail closed on divergence.

---

## ME-1 — Restore can resurrect a failure lock from a previous phase

**Severity:** Medium · **Stage:** 3 · **Status:** latent once restore is wired

**Evidence chain**

Phase advances clear the counters (`dispatcher.ts:824-827`, `1504-1507`,
`1660-1663`, `1687-1690`) but the restore merge is unconditional
(`session-snapshot.ts:122-134`), and `phaseLockRecovery`
(`dispatcher.ts:146-155`) derives the clearing phase from the current clock.

**Fix**

Store `snapshotPhaseFor(snapshot)` in the snapshot and merge only when it equals
the current session phase; otherwise drop the restored counts. Document which
counters are monotonic (see `03-monotonic-counters.md`).

---

## ME-2 — Every batch deep-clones the whole raster store and may query the checkpoint, but only four snapshot fields are ever read

**Severity:** Medium · **Stage:** 2, 4 (resource discipline) · **Status:** live waste

**Evidence chain**

`invokeBatch` (`dispatcher.ts:1799`) → `snapshotSessionMutable`
(`session-snapshot.ts:67-99`) → `cloneGridStore` (`55-63`) → `cloneGridEntry`
(`38-52`, `structuredClone` of every SoA field) and, when `lastCommitted` is
null, `checkpointRun` (`93-98`). `invokeBatch` reads only `snapshot.run`,
`snapshot.reflectionPhase`, `snapshot.roundsUsed` and `snapshot.idempotency`
(`1800-1806`, `1824-1832`); nothing consumes `gridStore`, `checkpoint`,
`toolNameCache`, `lastReflectionResolved`, `baitSeen`, `failureCounts`,
`lockedCalls`, `roundsByPhase`, `transcriptLength` or `persistedTranscriptLength`
because restore is never called.

A 1 m field of ~400 k cells carries ~28 `Float32Array`s (18 layers, 6 running
accumulators, weights, `qDay`; `src/farmbench/engine/spatial/layers.ts:147-158`),
roughly 45 MB per field, cloned per provider round, against the 256 MB LOD cap
(`lat.md/spatial-internals.md#Level of detail`; `lat.md/design-decisions.md#Resource discipline`).

**Fix**

Do not snapshot the grid until a rollback policy exists. If rollback is kept,
make the grid capture lazy/copy-on-write (e.g., capture `gridLiveChecksum` and
only clone when a rollback is actually requested, or snapshot per dirty chunk),
and cache the checkpoint at session creation instead of re-reading it.

---

## ME-3 — No post-restore validation gate for state or grid

**Severity:** Medium · **Stage:** 2, 4 · **Status:** missing guard

**Evidence chain**

`restoreSessionMutable` (`session-snapshot.ts:102-160`) never calls
`assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:15`) and never
verifies `gridLiveChecksum` (`src/farmbench/engine/spatial/grid-tick.ts:295`).
The dispatcher's invariant gate only runs on tool results
(`dispatcher.ts:1620`), and the hub inspects `FarmState` only, not `GridWorld`.

**Fix**

Before swapping: `assertStateInvariants(snapshot.run.state)`. Capture
`gridLiveChecksum(session.gridWorld)` in the snapshot and compare after the store
swap; throw a typed error on mismatch. Re-run
`assertNoCatalogReferences(snapshot.run.state, snapshot.run.catalog)` as the
commit boundary does.

---

## ME-4 — Provider turns and inference requests survive a rollback

**Severity:** Medium · **Stage:** 2, 5 · **Status:** evidence divergence

**Evidence chain**

`truncateRunAfterImpl` (`run-store.ts:1173-1219`) does not touch `provider_turn`
or `inference_request`. Both are written outside `commitSessionPhase`
(`run-store.ts:647,674,709`; `src/farmbench/providers/session.ts:652-660` batches
turns through the telemetry store).

**Impact**

After a rollback, replay/evidence tooling still lists turns and requests from the
discarded batch, while the transcript and snapshots were truncated.

**Fix**

Give `provider_turn`/`inference_request` a row watermark in the checkpoint and
delete rows past it in `truncateRunAfterImpl`, or explicitly mark them as retained
evidence and make the replay timeline ignore turns whose request id is not in the
restored transcript.

---

## ME-5 — Public type surface omits the session persistence/options and rollback primitives

**Severity:** Medium · **Stage:** 1 · **Status:** API gap

**Evidence chain**

`src/farmbench/public/ops-runner.ts:54-67` exports `ToolEnvelope`,
`ToolFailureData`, `ToolSession`, `createSession`, `invokeBatch`, `invokeTool`,
`availableTools`, `sessionState`, the envelope narrowing helpers, and nothing
else from `dispatcher.ts`. `SessionPersistence` (`dispatcher.ts:230-236`),
`SessionOptions` (`238-250`) and `BatchCall` (`1749-1754`) are not exported there,
nor are `snapshotSessionMutable`/`restoreSessionMutable`; `api-manifest.json`
pins the same set (only `invokeBatch` matches).

**Fix**

Export the types and the snapshot/restore functions (or a rollback token) from
`ops-runner.ts`, update `lat.md/public-api.md#API surface`, and regenerate
`src/farmbench/api-manifest.json`.

---

## LO-1 — Snapshot-owned maps are adopted by reference on restore

**Severity:** Low · **Stage:** 2 · **Status:** one-shot assumption

**Evidence chain**

`session-snapshot.ts:110,133-135` assign the snapshot's `Map`/`Set` objects to
the session. After restore, further calls mutate the snapshot. There is no
documented single-use contract.

**Fix**

Copy on restore (`new Map(...)`, `new Set(...)`), or document and assert that a
snapshot is consumed once.

---

## LO-2 — `cloneGridEntry` shares `lastDayClose`/`lastNightClosed` references

**Severity:** Low · **Stage:** 4 · **Status:** safe today

**Evidence chain**

`session-snapshot.ts:41-51` spreads `...entry` and overrides only `field`,
`dirty`, thermal arrays and `zoneIndexCache`. `lastDayClose` and
`lastNightClosed` are replaced wholesale and never mutated
(`grid-tick.ts:1727-1731,2022`).

**Fix**

`structuredClone` those two fields (or `Object.freeze` them at creation) so the
snapshot cannot be tainted by a future in-place edit.

---

## LO-3 — Rollup-cache generation counters and `lastStats` are not restored

**Severity:** Low · **Stage:** 4 · **Status:** telemetry only

**Evidence chain**

`session-snapshot.ts:147` clears only `entries`; `RollupCache`
(`rollup-cache.ts:23-32`) also carries `version`, `hits`, `misses`, `bumps`,
`lastBumpReason`, published by `sessionSpatialTelemetry`
(`session-commit.ts:42-52`). `GridWorld.lastStats`
(`grid-tick.ts:344-345`) is not captured at all.

**Fix**

Call `markRollupDirty(session.gridWorld.rollupCache, 'session-restore')` and set
`session.gridWorld.lastStats = []` in restore.

---

## LO-4 — The final transcript tail is never flushed at attempt close

**Severity:** Low · **Stage:** 2, 5 · **Status:** live loss

**Evidence chain**

`commitSessionPhase` (`session-commit.ts:86-101`) commits only up to the
previously persisted length; the current call's entry is appended afterwards by
`recordTranscriptEntry` (`dispatcher.ts:1062`). At attempt close,
`executeAttempt` writes a terminal snapshot (`src/farmbench/season/attempt.ts:739-743`,
`799-803`) but never appends the remaining transcript slice, so the last call's
entry (and any entries after the last commit) never reaches the store.

**Fix**

Before the terminal `writeSnapshot`, call
`store.appendTranscriptEntries(runId, session.transcript.slice(session.persistedTranscriptLength) as ...)`
and advance `persistedTranscriptLength` (the `RunStore` interface already exposes
`appendTranscriptEntries`, `run-store.ts:138-142`).

---

## LO-5 — `harnessErrors` is omitted from the snapshot without a stated policy

**Severity:** Low · **Stage:** 2 · **Status:** documentation/policy

**Evidence chain**

`ToolSession.harnessErrors` (`dispatcher.ts:298`) is appended on handler faults
(`1073-1080`) and read at attempt end (`src/farmbench/season/attempt.ts:693-696`;
`src/farmbench/providers/session.ts:1358`). `SessionMutableSnapshot` does not carry
it, so a restore keeps post-batch faults.

**Fix**

Decide explicitly: keeping harness faults is defensible (they are evidence and
must fail the attempt), but `lat.md/runner-internals.md#Session snapshots and
perturbation` should say that `harnessErrors` are retained, not restored, rather
than claiming "every mutable seam" is captured.
