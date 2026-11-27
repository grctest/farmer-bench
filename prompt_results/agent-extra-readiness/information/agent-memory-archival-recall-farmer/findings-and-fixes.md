# Findings and fixes — agent-memory-archival-recall farmer

Severity order: Medium → Low. Every finding cites a file/symbol pair with a live-caller chain or a seed-1 probe I actually ran (commands in [README.md](README.md)).

---

## F1 — Medium: the normalized `memory_snapshot` table is write-only

**File/symbol:** `src/farmbench/persistence/snapshot-storage.ts#persistTasksAndMemory:291-319` (INSERT at `:312-317`); live callers `snapshot-storage.ts:102` and `run-store.ts:971`. There is no SELECT of `memory_snapshot.memory_json` anywhere in `src/` (only DELETE at `snapshot-storage.ts:49` and `run-store.ts:1046`, and the DDL at `migrations.ts:57`).

**Live-caller chain (write):** `run-store` snapshot commit → `persistTasksAndMemory` → `INSERT INTO memory_snapshot`. **Read chain (actual):** `parseSnapshotRow:327-346` → `parsePersistedState(row.state_json)` → `assertStateInvariants` — memory comes from `state_json`, never from `memory_snapshot`.

**Impact:** `lat.md/engine-support.md#Memory and physics` and the comment at `snapshot-storage.ts:287-290` call the normalized tables "authoritative"; an operator querying `memory_snapshot` cannot recall archived values, and a restore that ever relied on that table would lose the archive. No silent loss occurs today because `state_json` carries memory.

**Fix:** either read memory back from `memory_snapshot` in `parseSnapshotRow` and reconcile it with `state_json`, or drop the "authoritative normalized read model" claim and document `state_json` as the sole persisted memory source; add a persist/restore seed-1 test asserting archive length and `archiveOverflowCount` after restore.

---

## F2 — Medium: memory state bypasses the fail-fast invariant hub

**File/symbol:** `src/farmbench/engine/state/invariants.ts#assertStateInvariants:104-159` and the delegated `state/invariants-*.ts` files — none contains a memory validator (no `memory` reference in `invariants*.ts`). Persisted read calls the hub at `snapshot-storage.ts:344`.

**Live-caller chain:** `parseSnapshotRow:327` → `parsePersistedState:332` → `assertStateInvariants:344` → (no memory check). Tool writes are validated only by `tools/registry/memory.ts#update_memory:334-421` → `parseMemoryPatch:351` / `applyMemoryPatch:536`.

**Impact:** a corrupted archive (oversized, wrong reasons, negative `archiveOverflowCount`) in a snapshot passes the persisted-read gate, so an agent can act on dishonest recall state.

**Fix:** add `assertMemoryState(state.memory)` to `assertStateInvariants`, checking section/entry limits, archive entry shape, `archive.length <= MEMORY_ARCHIVE_ENTRY_LIMIT`, and `archiveOverflowCount >= 0`; call it from `parseSnapshotRow` and from `update_memory` commits.

---

## F3 — Low: scratchpad archive stamps reflect clear/overwrite time

**File/symbol:** `src/farmbench/runner/phase-advance.ts#clearRunScratchpad:39-52` passes `state.clock` at clear time to `clearScratchpad`; `applyMemoryPatch:413-416` similarly stamps patches with the tool-call clock.

**Probe:** across 1,005 patches the archived entries' `archivedAt.day` advanced with the patching session (day 1 → 64), recording when the value was overwritten rather than when it was authored.

**Impact:** recalled scratchpad entries cannot be ordered by when the agent actually wrote the note, weakening the "reason and stamp" contract.

**Fix:** let `update_memory` accept an optional `authoredAt` stamp (validated as a past clock date) and store it on the entry; default clear-time stamps only when no authored stamp exists; add a seed-1 probe asserting a note written on day N and cleared on day N+k retains `archivedAt.day === N`.

---

## Evidence that passes (no finding)

Structured/legacy patch disjointness, identical-rewrite churn suppression, bounded archive (1000) with `archiveOverflowCount (5)`, filtered pagination with stable cursors, and correct scratchpad-clear gating are all source-verified and, where noted, runtime-probed.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Medium | `memory_snapshot` is INSERT-only; restore reads memory from `state_json` |
| F2 | Medium | No memory validator in the invariant hub; corrupted archive passes persisted read |
| F3 | Low | Scratchpad archive stamps use clear/overwrite day, not authoring day |
