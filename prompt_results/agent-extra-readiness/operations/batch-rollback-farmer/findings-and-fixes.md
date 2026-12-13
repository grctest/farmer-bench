# Findings and fixes

Severity-ranked. Every finding cites a file/symbol pair with its live-caller chain. Runtime probes were not run in this batch (see [verification.md](verification.md)).

## Summary

| ID | Severity | Finding |
| --- | --- | --- |
| F1 | Medium | `session.harnessErrors` is mutated by a batch but never captured/restored |
| F5 | Low | `get_grid_status` reads process-global tick stats instead of the session world |
| F2 | Low | Transcript restore is length-only; a >5 000-entry splice cannot be undone |
| F3 | Low | `gridWorld.lastStats` / rollup-cache counters are not restored |
| F4 | Low (latent) | `capacityResources` is mutable on `ToolSession` but not captured |
| F6 | Low (residual risk) | `run` is held by reference; rollback depends on engine immutability |

Counts: Critical 0, High 0, Medium 1, Low 5.

---

## F1 - `harnessErrors` escapes rollback (Medium)

**Evidence.** `ToolSession.harnessErrors: HarnessFault[]` is initialized at `src/farmbench/runner/dispatcher.ts:472` and appended by `pushHarnessError` (`dispatcher.ts:999-1005`) from the handler-exception path (`:1477-1481`) and the unregistered-result-code path (`:1495-1507`). `SessionMutableSnapshot` (`src/farmbench/runner/session-snapshot.ts:11-35`) has no such field and `restoreSessionMutable` (`:102-160`) never touches it. Provider code also appends on a thrown batch (`src/farmbench/providers/session.ts:1044-1048`).

**Impact.** A batch whose step raises a harness fault, then fails later, is rolled back in state but keeps the fault. Attempt-level classification reads `harnessErrors` (docs: `lat.md/tools.md#Dispatcher sessions`), so the attempt can be marked harness-failed despite a clean rollback, and retries accumulate faults.

**Fix.** Add `harnessErrors: [...session.harnessErrors]` to `SessionMutableSnapshot`; in `restoreSessionMutable` restore by truncating to the saved length (or merge monotonic like `failureCounts` if faults must be evidence-preserving). Keep `pushHarnessError` as the only writer.

## F5 - `get_grid_status` leaks another run's tick stats (Low)

**Evidence.** `liveGridSummary` in `src/farmbench/tools/registry/grid.ts` calls `lastGridTickStats()` with no argument (`grid.ts:86`). `lastGridTickStats(world?)` returns `world?.lastStats ?? lastStats` (`src/farmbench/engine/spatial/grid-tick.ts:287-290`); the module-global `lastStats` is written by every tick (`grid-tick.ts:1358-1359`). The tool is exposed as `get_grid_status` (`grid.ts:138`, domain `observe`, read-only) and the dispatcher supplies `context.gridWorld` (`dispatcher.ts:1466`), which is simply not forwarded.

**Impact.** With more than one session in the process, the LOD/degraded/phase/cell statistics shown to the agent can belong to another run. The live checksum (`grid.ts:90`) is correctly world-scoped, so rollback confirmation is not blocked - the diagnostic block is just untrustworthy.

**Fix.** Call `lastGridTickStats(context.gridWorld)` in `liveGridSummary`.

## F2 - Transcript restore is length-only (Low)

**Evidence.** Snapshot stores `transcriptLength` (`session-snapshot.ts:88`); restore sets `session.transcript.length = snapshot.transcriptLength` (`:136`). `commitSessionPhase` splices the head when the transcript exceeds `MAX_TRANSCRIPT_ENTRIES = 5_000` (`src/farmbench/runner/session-commit.ts:109-115`, `limits.ts:19`).

**Impact.** If a batch closes a phase while the transcript is over the cap, the dropped prefix cannot be reconstructed from a length; restore can leave a shorter array with holes/undefined slots or wrong entries. Rare but corrupts `sessionOperatorTelemetry` iteration (`dispatcher.ts:594`).

**Fix.** Snapshot a shallow copy of `session.transcript` (entries are immutable records) and restore with `splice(0, length, ...saved)`, or defer the trim until the batch commits.

## F3 - Spatial diagnostics not restored (Low)

**Evidence.** `GridWorld.lastStats` is mutable (`grid-tick.ts:306`) and `RollupCache` has mutable `version/hits/misses/bumps/lastBumpReason` (`src/farmbench/engine/spatial/parallel/rollup-cache.ts:36-45`); `restoreSessionMutable` only clears `rollupCache.entries` (`session-snapshot.ts:147`).

**Impact.** Diagnostics can report rolled-back ticks; correctness is unaffected because the memo entries are cleared.

**Fix.** Reset `lastStats` to the snapshot value and zero the counters in `restoreSessionMutable` (optional).

## F4 - `capacityResources` is a mutable uncaptured field (Low, latent)

**Evidence.** `ToolSession.capacityResources` (`dispatcher.ts:280`) is set once in `createSession` (`:391`, `:447`) and only read (`:627`, `:1460`). It is not in `SessionMutableSnapshot`.

**Impact.** No live defect today; any future mutating tool would bypass rollback.

**Fix.** Either mark it `readonly` in `ToolSession` or capture it in the snapshot.

## F6 - `run` held by reference relies on immutability (Low, residual risk)

**Evidence.** `run: session.run` (`session-snapshot.ts:71`) and `session.run = snapshot.run` (`:106`). Safe today because mutating calls replace the run (`dispatcher.ts:1556`, `:1608`) and scheduler code rebuilds arrays (`src/farmbench/tools/registry-work-orders.ts:2410`, `:2600-2603`). No in-place writer to `state.workOrders/pausedDays/priority/finance/clock` was found.

**Impact.** Any future in-place nested mutation silently escapes rollback.

**Fix.** Document the immutability contract beside `SessionMutableSnapshot`, or deep-freeze state in development builds.
