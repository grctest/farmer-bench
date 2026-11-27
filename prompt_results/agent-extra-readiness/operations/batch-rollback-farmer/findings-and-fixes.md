# Findings and fixes

Severity-ranked. Each row cites a file/symbol pair with its live-caller chain, or a `--seed 1` probe that was actually run.

| Severity | Finding | Evidence (source or probe) | Exact fix |
|---|---|---|---|
| Medium | `run` held by reference; rollback correctness depends on handler state-immutability | session-snapshot.ts#snapshotSessionMutable:71 + restore:106 vs dispatcher.ts:1508,1560 (identity swap) | Deep-clone run.state in snapshot or enforce/test no-in-place mutation |
| Medium | No agent tool exposes GridTickSnapshot / grid raster to confirm rollback | persistence/grid-snapshots.ts#getGridStatus:156 used only at cli/commands/replay.ts:103 | Add public get_grid_status tool |
| Medium | No public read of pre-batch watermarks/checkpoint | dispatcher.ts#ToolSession:280-300; session-snapshot.ts:88-98 | Expose sessionSnapshotStatus read |
| Low | Monotonic failureCounts/lockedCalls survive rollback by design | session-snapshot.ts#restoreSessionMutable:122-134 | Document the side effect in agent-visible error model |

## Evidence conventions
- **Source-verified** = read directly from `src/` or `lat.md/` at audit time; every claim cites `path:symbol` plus its live-caller chain.
- **Runtime-probed** = an actual command was executed for this audit (listed in `08-evidence-and-settlement.md` and `findings-and-fixes.md`).
- **Not probed** = no runtime command was run for that claim; do not treat it as empirically confirmed.
- A published helper with no in-repo caller, an advisory-only notice, or a metric that cannot change a decision is recorded as a finding, not a pass.
