# Findings and fixes

Severity-ranked findings for the post-commit immutability lens. Every finding cites a
file/symbol pair with its live-caller chain, or a committed artifact. **No runtime probe was run**
in this audit (operator brief: no tests, no season simulations, static evidence only), so all
entries are `source-verified`.

Severity definitions used here:

- **Critical** — the 365-day agent loop is blocked, or a public agent path silently rewrites
  committed rows.
- **High** — a documented integrity guarantee is defeated on a reachable path, or a public
  verification path always reports the wrong verdict.
- **Medium** — a latent integrity gap, branch/retention hazard, or documented sub-path that an
  agent or operator cannot use.
- **Low** — error typing, observability, dead code, or missing evidence.

| Id | Severity | One-line summary |
|---|---|---|
| F1 | High | NULL `state_hash` is trusted, so a tampered snapshot is accepted |
| F2 | High | `replay --resume --until-day` always reports a mismatch (and always fails `--strict`) |
| F3 | Medium | Post-commit guard covers only the suffix above the watermark; no read-side reconciliation |
| F4 | Medium | Table metadata columns are outside every digest |
| F5 | Medium | Agent has no readout of committed-row integrity |
| F6 | Medium | Handler-read arguments are missing from read-tool schemas and are rejected |
| F7 | Medium | Grid snapshot binding to "newest snapshot" loses committed grid truth |
| F8 | Low | Post-commit and canonicalization failures are not typed `PersistedDataError` |
| F9 | Low | Dead batch-rollback seam (`restoreSessionMutable`) is still paid for on every batch |
| F10 | Medium | Run seals (`manifest.json`, `archive.json`) can be silently rewritten |
| F11 | Low | Public `truncateRunAfter` is an unvalidated destructive store API |
| F12 | Low | Day logs, transcripts, provider turns and stored score carry no per-row digest |
| F13 | Low | `parsePersistedState` strict mode is published but has no live caller |
| F14 | Low | No committed season-level tamper probe for this lens |

Totals: **Critical 0, High 2, Medium 6, Low 6.**

---

## F1 — High: `parseSnapshotRow` trusts a NULL `state_hash`

- **Where:** `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` (lines 338–360).
- **Caller chain:** `RunStore.readLatestSnapshot` → `readLatestSnapshotImpl` → `readSnapshotImpl`
  → `parseSnapshotRow`; also `RunStore.readSnapshotStates` (`run-store.ts:607–632`) and
  `RunStore.readOpeningState` → `readOpeningStateImpl` (`run-store.ts:958–971`) → `parseSnapshotRow`.
- **Why it matters:** migration v5 backfills every existing `state_hash` (`run-store.ts:1025–1049`)
  and all writes set it (`snapshot-storage.ts:72–73, 84–97`), so a NULL digest on a readable
  (v10) store means tampering. The parser skips the digest check and returns the recomputed hash,
  so a tampered `state_json` is accepted whenever the invariant hub passes. The sibling
  `parseHashedRow` correctly fails closed on a NULL `row_hash` (lines 238–258). The unit suite
  already exercises the NULL branch and relies on invariants, not the hash
  (`tests/unit/persistence/integrity.test.ts:98–151`).
- **Fix:** make `parseSnapshotRow` treat NULL as `STATE_HASH_MISMATCH` for schema ≥ 5 (thread the
  schema version in, or require non-null), and add a migration rebuilding `state_snapshot` with
  `state_hash TEXT NOT NULL` (backfilling first). Keep a legacy branch only for pre-v5 stores,
  which `assertCurrentSchema` already refuses for read-only access.
- **Verification to add:** a test that edits an invariant-valid field (e.g. a notice message) and
  nulls the hash, then expects `PersistedDataError`.

## F2 — High: `replay --resume --until-day` always reports a mismatch

- **Where:** `src/farmbench/cli/commands/replay.ts#runReplayResume` (lines 189–299).
- **Caller chain:** `runCli` (`src/farmbench/cli.ts`) → `runReplay` (`replay.ts:302–406`) →
  `runReplayResume` → `RunStore.readSnapshotStates` (`run-store.ts:607–632`) and
  `stateHash` (`src/farmbench/engine/facade.ts:443–445`).
- **Why it matters:** two independent defects make `equal` false whenever `--until-day` is given:
  1. `resumeAt` is always the newest snapshot (line 216), while `targetTick` is an older snapshot's
     tick, so the advance loop (lines 246–254) never runs and the latest state is compared with an
     earlier snapshot.
  2. `resumedStateHash` is `stateHash()` = `canonicalHash` with the
     `farmbench-canonical-json-v1\0` domain prefix (`core/canonical.ts:49–58`), while
     `target.stateHash` is the plain `sha256HexUtf8` digest stored in `state_snapshot.state_hash`
     (`snapshot-storage.ts:72–73`). The two families cannot match.

  Consequently `--strict` always exits 1 and the non-strict evidence line always says `equal:
  false`, even for a perfect replay. Without `--until-day` the comparison is same-family and
  works. Docs promise `--strict` exits 1 only when the hashes differ
  ([[lat.md/cli-commands.md#Replay, timeline, and diff]]).
- **Fix:** set `resumeAt` and the grid records from the **target** snapshot (or advance from the
  target's predecessor), and compare within one family: use
  `sha256HexUtf8(canonicalStringify(session.run.state))` for the resumed state, or migrate
  `state_snapshot.state_hash` to the domain-prefixed `canonicalHash` and keep one public identity.
  Add a unit test that a no-op `--until-day` resume reports `equal: true` and `--strict` exits 0.

## F3 — Medium: the post-commit guard is suffix-only and never reconciled on read

- **Where:** `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents` (lines 142–230;
  the suffix start is lines 155–160, the loops 184–221).
- **Caller chain:** `commitSessionPhase` (`runner/session-commit.ts:77–110`) →
  `RunStore.commitPhase` → `commitPhaseImpl` (`run-store.ts:1275–1307`) → `writeSnapshotImpl`
  (`snapshot-storage.ts:62–107`) → `persistLedgerAndEvents`. Read side:
  `RunStore.readLedgerEvidence` → `readLedgerRows` (`snapshot-storage.ts:277–284`), called only by
  `src/_elysia/app/src/routes/runs.ts:593–599`.
- **Why it matters:** the equality guard only inspects `state.ledger.postings.slice(postingStart)`
  and the event equivalent. A rewrite of an older element (array length unchanged or grown) is
  never compared, and nothing on read checks that the normalized rows equal any snapshot's
  ledger/events. The snapshot is hashed from the rewritten state, so it verifies; the ledger table
  keeps the original row; the two evidence copies silently diverge. The docs claim
  `persistLedgerAndEvents` "rejects any post-commit edit"
  ([[lat.md/persistence-formats.md#Snapshot storage module]]).
- **Live in-place posting rewriters:** `src/farmbench/engine/agronomy.ts#withWeedOrderTags`
  (lines 754–769, called at `agronomy.ts:2222–2226`) and
  `src/farmbench/engine/crop-plan.ts#withPostingFieldId` (lines 25–37, called at
  `crop-completion-harvest.ts:514–535, 553–573`). Both map over the whole posting array and replace
  elements from a caller-supplied `beforeCount`; they are safe only because each caller captures
  that count immediately before appending. `src/farmbench/runner/reflection.ts#hasNonRoutinePosting`
  (lines 91–116) is another consumer that assumes append-only.
- **Fix:** at commit, compare the whole state prefix with stored rows (or persist a rolling chain
  digest per run and verify it), and on read reconcile `readLedgerRows`/`readEventRows` against the
  newest snapshot, failing on missing/extra/changed ids. Replace the `beforeCount` helpers with an
  append-returning API so no caller can address an old index.

## F4 — Medium: metadata columns are outside every digest

- **Where:** `src/farmbench/persistence/migrations.ts` v7 (lines 137–151) and v10 (lines 188–202);
  `snapshot-storage.ts` insert/read (lines 164–183, 277–294); `run-store.ts#readSnapshotStates`
  (lines 607–632) and `listSnapshotsImpl` (lines 1223–1272).
- **Caller chain:** `openReplayCursor` (`runner/replay-cursor.ts:76–103`) and
  `runReplayFrames`/`runReplayResume` consume `readSnapshotStates`; the dashboard consumes
  `listSnapshots`; the dashboard replay state view consumes `readEventEvidenceWithSeq`.
- **Why it matters:** `state_snapshot.state_hash` covers `state_json` only; the `tick`,
  `year_index`, `day`, `phase` columns are separate and never compared with the verified state.
  `readSnapshotStates` returns the column `tick` beside `parsed.state.clock` without an equality
  check, so a tampered tick silently misdirects `seekCursor` and frame labels. Likewise
  `ledger.tick`, `events.start_tick`, `ledger.posting_id` and `events.event_id` are not part of
  `row_hash` (`row_hash = sha256(payload_json)`, lines 185–189/204–208), so editing them passes
  every check. `grid_snapshot.field_id`/`seed` columns are likewise not compared with the hashed
  `record_json` (`grid-snapshots.ts:86–114`).
- **Fix:** derive each metadata column from the decoded payload and reject a mismatch on read (or
  include the columns in the digest). For snapshots, assert `row.tick === state.clock.ticks` and
  `row.year_index/day/phase === state.clock.*`. For rows, assert `posting_id === posting.id`,
  `tick === posting.tick`, `event_id === event.id`, `start_tick === event.startTick`. For grid,
  assert the columns equal `persisted.seed`/`persisted.record.fieldId`.

## F5 — Medium: no agent-visible integrity readout of committed rows

- **Where:** `src/farmbench/engine/observe-views.ts#buildObservationTail` (lines 5236–5270);
  `src/farmbench/engine/observe.ts#DayPostingObservation` (2095–2108);
  `src/farmbench/persistence/run-store.ts` evidence methods (593–598).
- **Caller chain:** `get_observation` tool (`tools/registry/observe.ts:316–361`) →
  `buildObservation` → tail view. The only consumers of `readLedgerEvidence`/`readEventEvidence`
  are the dashboard routes (`_elysia/app/src/routes/runs.ts:593–599`), and the
  `/api/runs/:runRef/integrity` route (runs.ts:735–806) does not call them.
- **Why it matters:** the persona must be able to check that a committed row survived and matches
  the store before/after acting. Today it sees only a current-day projection of in-memory state,
  with no digest, watermark or snapshot id, and it has no tool over the persisted evidence. The
  only store-backed agent read is `get_grid_status` (`tools/registry/grid.ts`).
- **Fix:** register a read-only `get_run_integrity` tool (or extend `get_records_status`) that
  returns schema version, run watermarks, latest snapshot hash, and verified ledger/event counts,
  surfacing any `PersistedDataError` code. Attach `snapshotId`/row digest to day posting/event
  observations or label them explicitly as unverified state.

## F6 — Medium: handler-read arguments are unreachable on read tools

- **Where:** `src/farmbench/tools/registry.ts#readToolArgKeys` (lines 303–380) and
  `#fallbackInputSchema` (435–465); `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`
  (1401–1420); `src/farmbench/runner/tool-validation.ts#validateToolArgs` (252–327).
- **Caller chain:** `invokeTool` → `invokeToolCore` → `validateToolArgs` → handler. Examples:
  `get_observation` (`registry/observe.ts:316–361` reads `mode` via
  `runner/dispatcher-transcript.ts#observationModeFromArgs` and `includeProvenanceGapReport` at
  observe.ts:322–329), `get_cash_flow_statement` (`registry/finance-tax.ts:487–497` reads
  `monthly`/`category`), `get_nav_breakdown` (`registry/observability.ts:1456–1471` reads
  `section`).
- **Why it matters:** generated read schemas keep only identity/filter/paging keys and close with
  `additionalProperties: false`, so those calls fail `VALIDATION_ERROR` before the handler. Two of
  them are documented agent capabilities ([[lat.md/providers.md#Agent observability]] for
  `get_observation({mode:'delta'})`, [[lat.md/catalog-domains.md#Registers and realism data]] for
  `includeProvenanceGapReport`). The delta observation, the monthly/category cash-flow split and
  the NAV section filter are therefore dead features.
- **Fix:** add the keys to `READ_ARG_ALLOWLIST`, or keep every argument the handler reads on a
  read schema; add a parity test that every `stringArgAny`/`numberArg` read on a read tool is
  declared or explicitly echoed.

## F7 — Medium: grid snapshot binding to the newest snapshot loses committed grid truth

- **Where:** `src/farmbench/persistence/grid-snapshots.ts#readLatestGridSnapshots` (86–114) and
  `latestGridSnapshotId` (117–130); `src/_elysia/app/src/sessions/manager.ts#HumanSession.finalize`
  (1144–1238, write at 1162).
- **Caller chain:** finalize → `RunStore.writeSnapshot` without grid records
  (`run-store.ts:505–511`) → a new terminal `state_snapshot` row. Later:
  `replay`/`resume`/grid status → `readLatestGridSnapshots` → `[]`. Phase commits earlier in the
  same session do pass `snapshotSessionGrid` (`session-commit.ts:87–96`).
- **Why it matters:** grid rows are bound to a snapshot id. Any grid-less snapshot written after a
  grid-bearing one hides the committed rasters from replay, `get_grid_status`, and human-session
  resume (`manager.ts:706`, `1714`), even though the rows still exist. The terminal snapshot is
  exactly the one replay wants.
- **Fix:** pass `snapshotSessionGrid(toolSession)` in `finalize` (the session owns the grid
  world), and make `writeSnapshot` require grid records whenever the run has a grid. As defense
  in depth, let `readLatestGridSnapshots` walk back to the newest snapshot that has grid rows and
  report which snapshot it used, failing if it is not on the same state lineage.

## F8 — Low: post-commit and canonicalization failures are not typed

- **Where:** `src/farmbench/persistence/snapshot-storage.ts:199` and `:218`
  (`throw new Error(...)`); `:345` (`canonicalStringify` outside the try/catch at 353–358).
- **Caller chain:** `commitPhaseImpl`/`writeSnapshotImpl` for the first two; `readSnapshotStates`/
  `readLatestSnapshotImpl` for the third.
- **Why it matters:** the documented read-side signal is `PersistedDataError` with
  `INVALID_PERSISTED_DATA`, `STATE_HASH_MISMATCH` or `ROW_HASH_MISMATCH`
  ([[lat.md/persistence-formats.md#Persisted JSON]]). A bare `Error` cannot be distinguished from
  an I/O failure by a caller or by attempt evidence, and a tampered row with an unsafe-integer value
  throws `TypeError` from canonicalization instead of a typed integrity error.
- **Fix:** throw `PersistedDataError('ROW_HASH_MISMATCH', ...)` from the conflict branches (with run
  id, row id and a retained-branch hint) and wrap canonicalization in the same try/catch as the
  invariants, rethrowing `PersistedDataError('INVALID_PERSISTED_DATA', ...)`.

## F9 — Low: dead batch-rollback seam is still paid for

- **Where:** `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable` (102–160) and
  `#snapshotSessionMutable` (67–99); `src/farmbench/runner/dispatcher.ts` (exports 106–110, call
  1799).
- **Caller chain:** `invokeBatch` calls `snapshotSessionMutable` on every batch; the returned
  snapshot is used only for `run`, phase and idempotency reads. `restoreSessionMutable` has no
  caller in `src/` or `scripts/` (the dispatcher docs state this explicitly,
  [[lat.md/tools.md#Dispatcher sessions]]).
- **Why it matters:** the snapshot deep-clones the entire grid store and issues a DB checkpoint on
  every batch for a rollback that never happens; and wiring it later would truncate
  snapshots/day logs/transcripts while retaining ledger/events (`run-store.ts:1173–1220`), mixing
  branch evidence and potentially tripping the `changed after commit` guard on a divergent replay.
- **Fix:** remove the dead restore seam and the per-batch deep clone, or finish it properly with
  branch-aware ledger/event handling (e.g. per-branch row namespaces) and a caller.

## F10 — Medium: run seals can be silently rewritten

- **Where:** `src/farmbench/cli/commands/archive-run.ts#runArchiveRun` (31–32);
  `src/farmbench/persistence/run-manifest.ts#writeRunManifest` (83–104);
  `src/farmbench/persistence/archive.ts#writeRunArchiveManifest` (214–224);
  `src/farmbench/persistence/atomic-write.ts#writeFileAtomic` (14–40).
- **Caller chain:** `runCli archive-run` → `withSingleRun` → `runArchiveRun` → the two writers.
- **Why it matters:** both seals are replaced atomically via rename. Re-running `archive-run` after
  any store edit re-computes `manifest.stateHash` and `archive.rootHash` over the edited tree,
  resetting the outer tamper evidence. The season manifest uses the exclusive writer
  (`season/manifests.ts:184–230`) and its `archiveSeal` remains a backstop, but a standalone run has
  no such outer seal.
- **Fix:** use `writeFileAtomicExclusive` for the first seal and refuse to replace an existing
  archive whose root differs, or gate re-sealing behind an explicit `--reseal` flag that prints the
  old and new roots.

## F11 — Low: public `truncateRunAfter` is an unvalidated destructive API

- **Where:** `src/farmbench/persistence/run-store.ts` (`RunStore.truncateRunAfter` 164–171,
  `truncateRunAfterImpl` 1173–1220); exported through `src/farmbench/public/persistence.ts`
  (`openRunStore`, `RunStore`).
- **Caller chain:** the only in-repo caller is `restoreSessionMutable`
  (`session-snapshot.ts:151–159`), which is itself unwired; any library/operator consumer can call
  it on a `RunStore`.
- **Why it matters:** caller-supplied integers are not validated or authorized. Passing zeros
  deletes every day log, snapshot, transcript, task and memory row for the run and resets
  watermarks, while ledger/event rows remain. It is a legitimate rollback primitive, but nothing
  binds it to a checkpoint actually taken in this session.
- **Fix:** keep it internal (remove from the public barrel), require an opaque checkpoint token minted
  by `checkpointRun` on the same handle, and validate `0 <= id <= current max`.

## F12 — Low: several committed tables have no per-row digest

- **Where:** `src/farmbench/persistence/migrations.ts` v1 day_log (lines 29–36), v4 transcript
  (67–78), v6 provider_turn (122–136), v2 run_score (56–64); readers `run-store.ts:802–826`,
  `:484–500`, `cli/commands/timeline.ts`.
- **Caller chain:** `timeline`/`replay`/report/dashboard → `listDayLogs`/`listTranscriptEntries`/
  `listProviderTurns`/`readRunScore` → `decodeJsonArtifact` (no hash check).
- **Why it matters:** a payload edit in these tables is accepted by every reader; only the archive
  root (if it is verified first) detects it. `timeline` and `replay` do not verify the archive
  before reading.
- **Fix:** add a `payload_hash` column (v11), write it beside every payload, and verify it in the
  readers; or at minimum route all evidence reads through the archive verification.

## F13 — Low: `parsePersistedState` strict mode is published but uncalled

- **Where:** `src/farmbench/persistence/persisted-json.ts#parsePersistedState` (100–188).
- **Caller chain:** all five calls pass no options or a plain value
  (`snapshot-storage.ts:342`; `run-store.ts:1006, 1040, 1105`;
  `invariants-standing-reload.ts:23`).
- **Why it matters:** the docs advertise strict mode ([[lat.md/persistence.md#Canonical state and
  persistence]]) but no snapshot read applies its safe-integer and collection-element checks. A
  published helper with no caller is a defect per the audit brief.
- **Fix:** call it on the snapshot/opening path (after F1), or delete the option and update the docs.

## F14 — Low: no season-level tamper probe for this lens

- **Where:** the persisted season path `src/farmbench/season/attempt.ts#executeAttempt` and its
  archive; the existing coverage is unit-level
  (`tests/unit/persistence/integrity.test.ts`, `tests/unit/p0-canonical-persistence.test.ts`,
  `tests/unit/persistence/migration-verification.test.ts`).
- **Why it matters:** there is no committed artifact that demonstrates, on a fixed seed, a full
  season's committed rows verifying and one altered row being rejected. The scripted reference
  year cannot supply it because it runs without a persistence handle
  (`runner/scripted.ts:198–205`).
- **Fix:** add a season-level integrity check (verify every snapshot and normalized row, publish
  counts and archive root beside `docs/reference/scripted-year-baseline.json`) and a regression
  test that edits a pre-watermark posting and expects a typed rejection.
