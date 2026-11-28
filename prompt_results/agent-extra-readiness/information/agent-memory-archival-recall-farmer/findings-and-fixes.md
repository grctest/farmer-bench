# Findings and fixes — agent-memory-archival-recall farmer

Severity order: Medium → Low. Structured/legacy patching, bounded recall, overflow counting and clear gating pass (runtime-probed).

Evidence labels: **source-verified** = direct file/symbol read plus live-caller chain on current source; **runtime-probed** = fixed-seed `--seed 1` probe executed this session (see `evidence/probe-log.md`); **committed-artifact** = design contract from committed `lat.md`/`README.md`/source definitions.

---

## M1 — Medium: normalized memory_snapshot is write-only

**File/symbol:** `src/farmbench/persistence/snapshot-storage.ts#persistTasksAndMemory:291-319` (INSERT `:311-318`); `#parseSnapshotRow:328-350`

**Live-caller chain:** Write: `run-store.ts:971 → persistTasksAndMemory → INSERT INTO memory_snapshot`. Read: `parseSnapshotRow:332 → parsePersistedState(row.state_json) → assertStateInvariants:344`. No `SELECT memory_json` anywhere in `src/` (only DELETE at `snapshot-storage.ts:49`, `run-store.ts:1046`).

**Evidence:** source-verified + committed-artifact (`lat.md/engine-support.md#Memory and physics` calls the table authoritative).

**Impact:** An operator querying `memory_snapshot` cannot recall archived values; no silent loss today because `state_json` carries memory.

**Fix:** Either reconcile `memory_snapshot.memory_json` into `parseSnapshotRow` and validate it, or drop the authoritative-read claim and document `state_json` as the sole persisted memory source; add a persist/restore seed-1 test asserting archive length and overflow count.

---

## M2 — Medium: memory state bypasses the invariant hub

**File/symbol:** `src/farmbench/engine/state/invariants.ts#assertStateInvariants:106-189` and delegated `invariants-*.ts` (no memory validator); `src/farmbench/persistence/snapshot-storage.ts:344`

**Live-caller chain:** `parseSnapshotRow:327 → parsePersistedState:332 → assertStateInvariants:344` → no memory check. Tool writes: `tools/registry/memory.ts#update_memory:334-421 → parseMemoryPatch:351 / applyMemoryPatch:536` only.

**Evidence:** source-verified.

**Impact:** A corrupted archive (oversized, wrong reasons, negative `archiveOverflowCount`) in a snapshot passes the persisted-read gate.

**Fix:** Add `assertMemoryState(state.memory)` to `assertStateInvariants`, checking section/entry limits, archive shape, `archive.length <= MEMORY_ARCHIVE_ENTRY_LIMIT`, `archiveOverflowCount >= 0`; call it on persisted reads and `update_memory` commits.

---

## M3 — Low: scratchpad archive stamps use clear/overwrite day

**File/symbol:** `src/farmbench/runner/phase-advance.ts#clearRunScratchpad:39-52`; `src/farmbench/engine/memory.ts#applyMemoryPatch:536-632`

**Live-caller chain:** `phase-advance → clearScratchpad(memory, state.clock)`; `update_memory.invoke → applyMemoryPatch(memory, patch, {clock})` stamps at tool-call time.

**Evidence:** runtime-probed: 1005 patches archived with days tracking the patching session; clear stamped day 300.

**Impact:** Recalled notes cannot be ordered by when the agent actually authored them.

**Fix:** Accept an optional validated `authoredAt` stamp in `update_memory`, store it on the entry, and default to clear time only when absent; add a seed-1 probe asserting authored day survives a later clear.

---

## Now-fixed / verified-passing (not open findings)

- **Pass — archival recall:** `MEMORY_ARCHIVE_ENTRY_LIMIT=1000`, `paginateMemoryArchive` filters by section/entry id and returns `overflowCount`; runtime-probed.
- **Pass — patch discipline:** structured/legacy disjoint, identical rewrites create no archive churn; runtime-probed.
- **Pass — observable overflow:** oldest dropped and `archiveOverflowCount` surfaced; runtime-probed (1000 retained, 4 dropped).
- **Pass — scratchpad clear gating:** `update_memory` does not count as reflection (`dispatcher.ts:1483-1490`).

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| M1 | Medium | memory_snapshot INSERT-only; restore reads state_json |
| M2 | Medium | No memory validator in the invariant hub |
| M3 | Low | Scratchpad archive stamps use clear day, not authoring day |
