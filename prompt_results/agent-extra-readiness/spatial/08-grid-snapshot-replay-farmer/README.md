# Grid-snapshot-replay farmer — agent-readiness audit

**Lens:** grid snapshots round-trip through a real SQLite commit and replay.

**Persona:** an AI agent plays a 365-day season through the public tool surface at a fixed seed,
snapshots a live field mid-season, lets the run commit it to SQLite, stops, replays from the
persisted record, and checks that restored rasters and the final `stateHash` match the
uninterrupted run. No live model provider is invoked.

**Verdict: READY-WITH-GAPS.** The commit/restore chain is genuinely live for AI-mode agent
sessions: `end_phase` → `commitSessionPhase` → `snapshotSessionGrid` → `commitPhase` →
`writeSnapshotImpl` → `persistGridSnapshots` writes hashed grid rows, and `createSession` /
`restoreGridSnapshotsForReplay` rebuild rasters and verify checksums. The two material gaps are
(1) there is **no dispatchable replay/restore tool** — replay is an operator CLI path, so the
agent cannot close its own loop — and (2) `readLatestGridSnapshots` binds grid rows to the newest
`state_snapshot` id, so any commit path that writes a snapshot without a grid callback (game-mode
`finalize`, scripted `persistScoredRun`) hides earlier grid rows and restores nothing.
`encodeFieldDelta` — the helper the docs name for the field-level delta — has no live caller in
`src/`; the persisted record uses `encodeRecordFieldDelta` instead.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_grid_status` exposes snapshot id, delta checksum and dirty chunks; no replay/restore tool, no snapshot data in `buildObservation`. |
| 2 | Snapshot | [02-snapshot.md](02-snapshot.md) | `snapshotFieldGrid` produces a checksummed, thermal-bearing record; capture is implicit, not agent-invoked. |
| 3 | In-memory round-trip | [03-in-memory-round-trip.md](03-in-memory-round-trip.md) | `restoreFieldGrid` → `restoreGrid` rejects tampered/truncated records and rebuilds arrays. |
| 4 | Delta encoding | [04-delta-encoding.md](04-delta-encoding.md) | Sorted chunks and deterministic payload; `encodeFieldDelta` is dead in `src/`; persisted record carries redundant full rasters + deltas. |
| 5 | SQLite commit | [05-sqlite-commit.md](05-sqlite-commit.md) | Live `commitSessionPhase` grid callback reaches `persistGridSnapshots` with a SHA-256 record hash. |
| 6 | Persisted read | [06-persisted-read.md](06-persisted-read.md) | Newest-snapshot binding, hash-verified, ordered by field — but can hide grid rows. |
| 7 | Replay | [07-replay.md](07-replay.md) | CLI `--resume`/default replay restores rasters and compares stateHash; no dispatchable agent path. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Persisted-replay evidence is operator CLI + committed tests, not agent-observable; no 365-day runtime probe. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact
file/symbol fixes, including a **Resolved since prior audit** subsection.

## Design docs consulted (section 1 of the prompt)

`README.md`; `lat.md/spatial-realism.md` (Grid truth, Grid snapshots);
`lat.md/persistence-formats.md` (Grid snapshots, Snapshot storage module);
`lat.md/persistence.md` (Run store); `lat.md/architecture.md` (Run lifecycle);
`lat.md/simulation.md` (Phase clock, Tick ordering, Determinism);
`lat.md/spatial-internals.md` (Delta encoding, Grid IO);
`lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` (`get_grid_status` entry);
`lat.md/cli-commands.md` (Replay flags); `lat.md/design-decisions.md`,
`lat.md/state-model.md`, `lat.md/provenance-integrity.md`. Per the prompt, `plans/`,
`deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded.

## Evidence labels

- **source-verified** — read in this checkout (all stage claims).
- **committed-artifact** — committed test/source artifact read as static evidence (no tests run).
- **historical** — the prior report in this folder, treated only as a lead.
- **runtime-probed** — none. The operator forbade test commands and fixed-seed dispatcher
  probes; runtime behavior was **not** re-probed. All findings rest on static file/symbol
  evidence and live-caller chains, not on executed observations.

## Scope note

Farmer home life and post-death succession are out of scope. Archive bundles, migration tooling
and ledger replay are only touched where a grid snapshot directly changes them.
