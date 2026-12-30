# Verification

Verification run on 2026-12-29 against the current `src/`, `lat.md/` tree and a
fixed-seed `--seed 1` probe.

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | The symbol and its live-caller chain were read in the current source tree. |
| `runtime-probed` | Observed through the public dispatcher and/or the store API with fixed seed `1`. |
| `committed-artifact` | Read from the shipped seed-1 reference JSON in `docs/reference/`. |

## Probe

- Script: `probes/probe-watermark.seed1.ts`
- Output: `probes/probe-watermark.seed1.out`
- Command:
  `bun prompt_results/agent-extra-readiness/integrity/snapshot-watermark-farmer/probes/probe-watermark.seed1.ts`
- Fixed seed: `1`

### Probe stages and observed results

| Stage | Observation |
|---|---|
| Orientation | `get_observation` → `OK`; no tool name matches `watermark\|cursor\|snapshot\|replay\|checkpoint\|append`; observation JSON contains no `watermark`; cursor exists in `run_meta` (`1, 0`) but is not exposed. |
| Commit series (4 days, 16 commits) | Every commit left `posting_watermark === state.ledger.postings.length === ledger rows` (2, 3, 19, 20, 21, 26, 27, 28, 33, 34, 35, 40). `end_day` at an unchanged tick added no snapshot and did not advance the cursor. |
| Commit retry | Two identical `store.commitPhase` calls: snapshots unchanged (17), cursor unchanged (40), duplicate day-log payload deduped. |
| Replay | 17 snapshots, 0 duplicate ticks, 40 unique posting ids, 0 repeated diff-added ids (39 added across 16 diffs), paged cursor indices `[0..4]` / `[5..9]`, seek works. |
| Rollback + rescan | Checkpoint `{dayLogId 21, snapshotId 17, transcriptId 16}`; after truncate snapshots revert to 17 and the cursor resets to 0; re-committing the checkpoint state sets the cursor to 40 while **47** ledger rows remain (7 orphans, `readLedgerEvidence` = 47). |
| Nightly snapshot mode | `end_phase` daylight commits left the cursor unchanged while state postings grew (2 → 3, cursor 2); the cursor jumped to 19 at the night snapshot. |
| `parseSnapshotRow` | All 17 snapshot rows parsed and hash-verified without error. |

## Source symbol anchors and live-caller chains

| Anchor | Present | Live caller chain |
|---|---|---|
| `src/farmbench/persistence/snapshot-storage.ts#readWatermarks` | yes | `persistLedgerAndEvents` (`snapshot-storage.ts:168`) only |
| `src/farmbench/persistence/snapshot-storage.ts#readWatermarksOrNull` | yes | `readWatermarks`; `RunStore.readAppendWatermarks` (`run-store.ts:629`) — **no production caller** |
| `src/farmbench/persistence/snapshot-storage.ts#writeWatermarks` | yes | `persistLedgerAndEvents` (`snapshot-storage.ts:240`) → `writeSnapshotImpl` (`:68`) → `commitPhaseImpl` (`run-store.ts:1408`) |
| `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` | yes | `readSnapshotImpl` (`:410`), `readSnapshotStates` (`run-store.ts:679`), `readLatestSnapshotImpl` (`run-store.ts:1025`) |
| `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents` | yes | `writeSnapshotImpl` ← `commitPhaseImpl` ← `RunStore.commitPhase` ← `commitSessionPhase` / CLI `persistScoredRun` |
| `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` | yes | `commitPhaseImpl` (`run-store.ts:1430`) and `writeSnapshot` (`run-store.ts:540`) |
| `src/farmbench/runner/session-commit.ts#commitSessionPhase` | yes | `advanceSessionPhase` (`phase-advance.ts:162`) and `persistReflectionResolution` (`:204`) |
| `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable` | yes | re-exported by dispatcher; **no production caller** (tests only) |
| `src/farmbench/persistence/run-store.ts#truncateRunAfterImpl` | yes | `RunStore.truncateRunAfter` (`:633`) ← `restoreSessionMutable` (`session-snapshot.ts:152`); no production caller |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | `get_observation` (`tools/registry/observe.ts:350`), `play.ts`, `delegation.ts`, performance/validity |
| `src/farmbench/tools/registry/observe.ts#get_observation` | yes | `TOOL_REGISTRY` → dispatcher `invokeTool` |
| `src/farmbench/runner/replay-cursor.ts#openReplayCursor` | yes | CLI `replay.ts:79,145`; not in `TOOL_REGISTRY` |

## lat.md references

| Reference | Resolved | Note |
|---|---|---|
| `lat.md/persistence-formats.md#Snapshot storage module` | yes | names `readWatermarks`/`writeWatermarks`; omits `readWatermarksOrNull` |
| `lat.md/provenance-integrity.md#Snapshot integrity` | yes | describes hash-verified snapshots; does not mention cursor bounding |
| `lat.md/runner-internals.md` | yes | commit helpers section documents `commitSessionPhase`; no cursor-per-commit guarantee for nightly mode |
| `lat.md/persistence.md` | yes | run store / migrations v5 watermarks |

## Tests run

| Command | Result |
|---|---|
| `bun test tests/unit/persistence/integrity.test.ts -t "commits append only new"` | 1 pass / 0 fail |

## Limitations

- A full live 365-day dispatcher year was not run; the simulator costs roughly
  10 s+ per simulated day in this environment (the 4-day probe took ~2 minutes).
  Year-scale evidence is limited to the fixed-seed 4-day probe, source
  verification, the persistence unit test, and the committed seed-1 reference
  artifacts.
- The committed `docs/reference/scripted-year-baseline.json` records
  outcome/NAV/final hash for seed 1 but **no watermark/cursor facts**, so
  year-scale watermark advancement cannot be confirmed from it.
- Rollback and replay were exercised through the store/replay API, because
  neither is reachable from the agent's public tool surface.

