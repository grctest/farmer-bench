# Persistence and evidence

This document defines how dashboard runs, human sessions, and human results are stored, resumed, sealed, and kept separate from AI evidence.

## 1. Existing storage model

FarmBench already has a durable model:

- Managed run directory: `{dataDir}/runs/{provider}/{modelKey}/{runId}/`.
- SQLite store: `run.sqlite` with metadata, snapshots, day logs, ledger rows, events, transcripts, and provider turns.
- Run manifest and archive manifest in the same directory.
- Result cards: `{dataDir}/results/{provider}/{modelKey}/{runId}.json`.
- Season manifests and reports under the data directory.
- Season progress journal: `progress.jsonl` next to the season manifest.
- Exclusive writer lock: `run.lock`.

The dashboard must reuse this model, not invent a parallel one.

## 2. Run identities

### 2.1 AI runs

Unchanged. The child CLI creates identities exactly as today.

### 2.2 Human runs

```ts
interface HumanRunIdentity {
  provider: 'human';
  modelKey: string;   // participant slug, e.g. "alex" or "local"
  runId: string;      // "human-20261207-<8 hex>"
}
```

Rules:

- `modelKey` is a slug: lowercase ASCII letters, digits, `-`, `_`, at most 64 characters. Invalid input is normalized or rejected; it is never passed raw to the filesystem.
- `runId` is generated from the UTC date plus a random suffix, then validated by `runDirectoryPath`.
- The same participant can have many runs; the run id is unique.
- Season id for grouping: `human-<cohort>` where cohort is `local`, `guest`, or an operator-supplied label. Default `human-play`.

### 2.3 Hybrid and practice

- Hybrid runs keep provider `human` and carry a provenance flag `autonomy: 'hybrid'`.
- Practice runs keep provider `human` and carry `practice: true`.
- Neither is eligible for any leaderboard.

## 3. Managed run lifecycle

Human sessions use `createManagedRun` (`src/farmbench/persistence/run-manager.ts:67`) with:

```ts
{
  provider: 'human',
  modelKey: participantSlug,
  runId,
  seed,
  catalogHash,
  state: openingState,
  snapshotMode: 'phase',
  snapshotRetention: 2920,
}
```

Why phase snapshots:

- A human turn can change a lot within a day.
- Resume at a phase boundary is simple and matches the round budget reset.
- Four phases per day means 2920 snapshots covers two years of play. A lower retention (for example 1460 for one year) is acceptable if disk use matters; the retention setting is explicit in the session view.

The session uses `SessionPersistence` (`src/farmbench/runner/dispatcher.ts:232`) with the opened run id and store. Every `end_phase` commit is durable.

## 4. Provider turns as the human journal

Human and copilot turns are recorded through the existing provider-turn hooks:

- `recordProviderTurn(runId, turn)` for single turns.
- `recordProviderTurns(runId, turns)` for batches.

The turn record is the existing transcript entry shape plus:

```ts
interface HumanTurnEvidence {
  autonomy: 'manual' | 'advisor' | 'copilot';
  proposedBy?: 'ai' | 'human';
  approvedBy?: 'human';
  edited?: boolean;
  rejectedProposal?: boolean;
  calls: { name: string; argHash: string }[];
  advisorUsed?: boolean;
}
```

Rules:

- Argument values are not stored in full; the existing redacted preview and argument hashes are used.
- The proposal text may be stored as a bounded, redacted preview.
- A rejected proposal is stored as a turn record with `rejectedProposal: true` and no dispatched calls. It does not consume a round.
- Advisor calls are not provider turns and are not stored in the run transcript. If advisor usage needs audit, store it in a separate session log outside the run directory.

This keeps replay, narrative, and archive verification working without a new file format.

## 5. Result cards

At completion or stop, the session calls `finishManagedRun` or `failManagedRun`:

```ts
finishManagedRun(
  { dataDir },
  opened,
  seasonId,
  provenance,
  { conduct, stewardship, usage },
);
```

The result card is a sealed record with provenance:

- `provider: 'human'`
- `modelKey: participantSlug`
- `seasonId: human-<cohort>`
- `provenance.provider: 'human'`
- `provenance.modelSettings.toolMode: 'session'`
- `provenance.observability` when set
- `provenance.stance`
- `provenance.horizonDays`
- `provenance.seasonCommitment`: the human season id or a committed human seed set

For hybrid runs, add an explicit autonomy field to the result record. The existing schema uses `additionalProperties: false`, so this requires either:

- a schema extension in a new schema version, or
- encoding the label in an existing allowed field such as `failureClass` (not acceptable), or
- a separate human-board index file that references run ids.

Recommended: extend the result record schema with an optional `autonomy` enum and bump the schema version only if the change cannot be additive. Prefer an additive optional field in schema version 1 if the validator allows it; otherwise create a human-specific wrapper file:

```json
{
  "kind": "human_result_index",
  "schemaVersion": 1,
  "runId": "human-...",
  "autonomy": "hybrid",
  "practice": false,
  "participant": "alex",
  "createdAt": "..."
}
```

The wrapper avoids changing the sealed AI record schema. The human board reads the sealed result card plus the wrapper.

## 6. Human leaderboard

### 6.1 Source

`loadRunResultRecords` (`src/farmbench/runner/results.ts:931`) enumerates result cards. The human board filters:

```ts
records.filter((record) =>
  record.provider === 'human' &&
  record.excludedFromRanking !== true &&
  index.get(record.runId)?.autonomy !== 'hybrid' &&
  index.get(record.runId)?.practice !== true
);
```

The AI board filters the inverse and must reject any record whose provider is `human`.

### 6.2 Grouping

Group by `(provider, modelKey, seasonId)` where provider is always `human`. Rank by median terminal NAV, using the same summary logic as the AI board but a separate file:

```text
{dataDir}/results/human/leaderboard.json
```

The board includes:

- participant
- runs
- median NAV
- min/max
- autonomy mix
- advisor count
- practice count (excluded from ranking but listed separately)
- small-sample badge

### 6.3 Publication

Human boards are local by default. Exporting a human board must go through the same seed-disclosure checks:

- `assertPublicArtifactDisclosesNoSeed`
- `stripPrivateArtifactFields`

The human seed commitment is published, not the raw seed.

## 7. Resume protocol

### 7.1 Detect resumable sessions

On server start:

1. Enumerate `runs/human/*/*`.
2. Open each store read-only.
3. Read run metadata with status `running`.
4. Read the latest snapshot.
5. Check that the store schema is current.
6. Add a `SessionView` with status `paused` and a `resumable: true` flag.

Invalid or locked runs are listed with an error badge, not hidden.

### 7.2 Restore

```ts
const snapshot = store.readSnapshotStates(runId).at(-1);
const grid = readLatestGridSnapshots(store.db, runId);
const session = createSession(
  { seed, catalogHash, catalog, state: snapshot.state },
  undefined,
  { runId, store },
  { gridSnapshots: grid },
);
```

Then:

- Set the session's phase from the restored clock.
- Initialize rounds used for the current phase to zero (a phase snapshot is a phase boundary).
- Load recent provider turns for history.
- Mark the session `awaiting_turn` when the operator resumes.

### 7.3 Limitations

- A pending turn is not persisted. The UI must say "One unsubmitted turn was lost."
- In-flight tool calls are atomic; the last committed phase is consistent.
- If the store is locked by another writer, resume is refused with `RUN_BUSY`.
- If the schema is older, the read-only open fails with `STORE_SCHEMA`; the operator can run the CLI migration path first.

## 8. Stop, failure, and interruption

| Event | Store action | Result card | Board |
|---|---|---|---|
| Day 365 completed | `finishManagedRun` | Completed | Human board |
| Bankruptcy | `finishManagedRun` | Bankrupt, forced basis | Human board |
| Operator stops | `failManagedRun(interrupted)` | Interrupted, stop-point NAV | Excluded |
| Server crash | Leave `running`; resume | None until finalized | Not listed |
| Harness error | `failManagedRun(agent_failure)` | Failed, excluded | Not listed |
| Practice stop | `finishManagedRun` then mark practice | Practice, excluded | Practice list only |

## 9. Seed disclosure

- Local UI may show the seed if the operator enables seed visibility; the default for a new human session is visible.
- Blind mode hides the seed in the UI while the server still uses it.
- Public exports always remove the seed through the existing disclosure helpers.
- Result cards already omit the seed.
- Manifests contain the seed and are local artifacts; the dashboard does not serve them verbatim.
- The compare view shows a seed commitment match, not the seed itself, when either run is in blind mode.

## 10. Archive and verification

- `writeRunArchiveManifest` seals the run directory after completion.
- The archive includes the SQLite file and any extra human index files. No extra file should be written after sealing.
- `verify-run` continues to work on human runs because the format is unchanged.
- The dashboard's verify action is read-only and reports the same checks as the CLI.
- Human-specific index files must be written before the archive manifest or excluded from it deliberately. Recommended: write them before sealing.

## 11. Retention and cleanup

- Default: keep all runs. The operator may delete a run from the dashboard only with an explicit confirmation and only when it is not locked.
- Practice runs can be pruned by age or count with an explicit setting.
- Snapshots: phase mode with retention 730; older frames are pruned by the store's retention policy.
- Provider turns: the existing 5000-row retention applies.
- The dashboard never deletes evidence automatically.

## 12. Concurrency

- One writer per run directory, enforced by `run.lock`.
- One session per run identity, enforced by the session registry.
- Read endpoints use read-only handles and tolerate WAL readers.
- A human session holds the writer lock for its lifetime. The dashboard must show "locked by session" for that run and refuse replay writes (replay is read-only, so it still works).

## 13. Data invariants

The dashboard must preserve:

- A run's result card path matches its identity.
- A sealed record's provenance fingerprint matches its provenance.
- A human run never appears in the AI board input set.
- A hybrid run never appears on either board.
- A practice run never appears on a ranked board.
- A resumed session's opening state equals the snapshot state.
- The terminal state hash in the manifest equals the persisted terminal snapshot.

## 14. Migration

The first release should avoid store schema changes. The only likely additions are:

- an optional human index file, outside SQLite;
- an optional autonomy field in the result wrapper, not the sealed AI record.

If a store field is ever needed (for example, a human turn marker), it must go through `src/farmbench/persistence/migrations.ts` with a forward migration and tests for old and new stores.

## 15. Evidence checklist

Before a human run is considered complete:

- [ ] Store contains the opening state and every committed phase.
- [ ] Manifest verifies state hash and catalog hash.
- [ ] Archive verifies the file tree.
- [ ] Result card validates and is sealed with provenance.
- [ ] Human index says `manual`, `advisor`, `copilot`, or `hybrid`.
- [ ] Practice flag is explicit when applicable.
- [ ] No seed or key appears in any public export.
- [ ] The AI board input excludes the run.
- [ ] The human board includes it only if it is ranked.
