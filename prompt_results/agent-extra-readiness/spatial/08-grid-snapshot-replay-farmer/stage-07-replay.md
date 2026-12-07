# Stage 7: Replay

Stop and replay a seeded season from the persisted record: do restored rasters and final
stateHash match the uninterrupted run?

| Gate | Status |
| --- | --- |
| Exposed | Yes (CLI) |
| Reachable | Yes (`replay --resume`) |
| Executed | Not re-probed |
| Effective | Yes (state-hash compared) |
| Observable | Yes (JSON report) |
| Settled | Yes |
| Repeatable | Yes |

## Trace

- Tool/schema: `runReplay`/`runReplayResume` (`cli/commands/replay.ts:290`, `:190`).
- Registration/availability: CLI command, not a registry tool.
- Handler: reads the newest state snapshot and grid records, `createSession(...,
  {gridSnapshots: records})` (`:222-232`), advances `end_phase` until the target tick
  (`:242-248`), then compares `stateHash(session.run.state)` with the target snapshot's
  `stateHash` (`:249-252`).
- Engine mutation: advances the restored session.
- Scheduler/Night caller: `invokeTool(session, 'end_phase')`.
- Persisted state/invariants: restores the state snapshot plus grid base rasters
  (`dispatcher.ts:399-402`).
- Observation/alert: report carries `restoredChecksum`, `resumedChecksum`, both hashes and
  `equal`; `--strict` exits 1 on mismatch (`:253-274`).
- Ledger/NAV: the state hash covers ledger and NAV-relevant state.
- Source symbol: `replay.ts:203-274`, `dispatcher.ts:400`.
- Evidence class: source-verified; runtime **not re-probed**.

The replay is a genuine persisted-record replay that asserts hash equality. However,
`createSession` only calls `restoreFieldGrid` on the base record; it does not re-apply the
persisted deltas or call `assertRestoredGridChecksum`. The separate
`restoreGridSnapshotsForReplay` (used at `replay.ts:344` for the non-resume report) is the only
delta consumer (GS-02).
