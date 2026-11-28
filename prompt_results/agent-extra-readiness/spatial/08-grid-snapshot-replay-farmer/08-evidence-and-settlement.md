# Stage 8 — Evidence and settlement

A fixed-seed year produces strong raster evidence but incomplete agentic evidence. `[SOURCE][RUNTIME]`

## Observable now

- Snapshot capture with checksum (stage 2), in-memory tamper rejection (stage 3), deterministic delta codec (stage 4).
- Real SQLite commit with 18 layer rows and 18 deltas (stage 5), newest-record verified read (stage 6).
- Fresh-world replay restoring the exact per-field checksum, including a forced coarsened field (stage 7).

## Not observable

- `get_grid_status` has no live checksum in its top-level payload, no `lastNightClosed`, no cache version/bumps (F2).
- No dispatcher `snapshot_grid`/`replay_grid` tool (F4); the prompt's `observability.ts` citation is stale (F5).
- Replay cannot resume a season, so final-`stateHash` equivalence is unmeasured (F1).
- `encodeFieldDelta`/`computeDirtyChunks` are bench/test-only (F3); duplicate-state commits skip grid re-persistence by design (F6).

## Fix order

F1 (resume path) → F2 (telemetry in `get_grid_status`) → F3 (codec helper wiring) → F4/F5/F6 (tool surface, citation, doc rule). See [findings-and-fixes.md](findings-and-fixes.md).
