# Verification

Run: unattended source-only audit under `prompt_results/_rerun/RULES.md`.

## Verified from source

- Archive append/cap/overflow: `engine/memory.ts:38-61`, `629-638`, `668-674`;
  invariant `engine/state/invariants.ts:339-372`.
- Patch forms are disjoint: `parseMemoryPatch` (`engine/memory.ts:349-540`).
- Structured overwrite detection uses `JSON.stringify` (`memory.ts:607-618`).
- Scratchpad overwrite does not archive (`memory.ts:635`); day-close clearing does
  (`memory.ts:646-675`; `runner/phase-advance.ts:42-62`, `126-132`, `179-186`).
- `update_memory` is excluded from reflection activity
  (`runner/dispatcher.ts:1518-1520`; `runner/reflection.ts:180-184`).
- Archive paging filters then slices by index (`engine/memory.ts:743-765`);
  `get_memory` exposes it (`tools/registry/memory.ts:311-328`).
- Memory persists inside `state_json` and is hash-checked and invariant-checked on restore
  (`persistence/snapshot-storage.ts:328-377`); `memory_snapshot`/`tasks` have no readers
  (`snapshot-storage.ts:44-57`, `291-319`; `persistence/run-store.ts:1088-1092`).

## Not verified

- **Runtime behavior: not re-probed.** No dispatcher probe or season was run (batch rules),
  and no model provider was invoked. The overflow-skip scenario is derived from the cursor
  arithmetic and the front-dropping cap, not from an executed sequence.
- No persist/restore cycle was executed; the round-trip claim is from the canonical
  `state_json` read/write path.

## Environment

- No I/O (EIO) errors were encountered on the paths read.
- Commands used: file reads and source scans only.
