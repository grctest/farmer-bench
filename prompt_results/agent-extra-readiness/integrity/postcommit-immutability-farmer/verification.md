# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree, with one fixed-seed (`--seed 1`) dispatcher probe.

## Evidence classes

- `runtime-probed`: output of `probes/probe-postcommit.seed1.ts` (run with `bun`, fixed seed `"1"`).
- `source-verified`: symbol/caller trace against the current tree.

## Probe command and result

```sh
bun prompt_results/agent-extra-readiness/integrity/postcommit-immutability-farmer/probes/probe-postcommit.seed1.ts
```

Seed-1 probe summary:

| Stage | Observed |
|---|---|
| Orientation | `get_observation`, `get_financial_report`, `get_events` → `OK`; 1 opening posting, 0 events pre-mutation |
| Event arm | `arm_disaster_campaign` (`eventId: drought`, `startDay: 3`) → `OK`, 1 event in state |
| Posting commit | 3 `end_phase` `OK`; 19 postings = 19 `ledger` rows; 1 event = 1 `events` row; 5 snapshots |
| Public rewrite tools | `[]` (none) |
| In-place edit below watermark | `accepted`; normalized row intact; snapshot carries rewritten memo |
| Append-id collision (rescan) | `rejected: ledger posting POST-000001 changed after commit` |
| Tamper: ledger payload | `blocked: ROW_HASH_MISMATCH` |
| Tamper: snapshot state | `blocked: STATE_HASH_MISMATCH` |
| Tamper: event payload | `blocked: ROW_HASH_MISMATCH` |
| Replay read (read-only reopen) | 19 ledger, 1 event, 5 frames; terminal clock day 2 morning ticks 4; hashes reproduced |

## Source symbol anchors

| Anchor | File present | Symbol present | Live caller |
|---|---|---|---|
| `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents` | yes | yes | `writeSnapshotImpl` → `commitPhaseImpl` → `RunStore.commitPhase` → `commitSessionPhase` → dispatcher |
| `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` | yes | yes | `readSnapshotStates`, `readSnapshotImpl`, `readOpeningStateImpl` |
| `src/farmbench/persistence/snapshot-storage.ts#parseHashedRow` | yes | yes | `readLedgerRows` / `readEventRows` → `readLedgerEvidence` / `readEventEvidence` |
| `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` | yes | yes | `createRun:403`, `writeSnapshot:551`, `commitPhaseImpl:1431` |
| `src/farmbench/runner/session-commit.ts#commitSessionPhase` | yes | yes | `phase-advance.ts:162,204` → dispatcher |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | `get_observation` tool → dispatcher |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | `registry.ts` tool schema assembly |

## Docs read

Only non-test `lat.md` docs and `README.md`:

- `lat.md/persistence-formats.md` (Snapshot storage module, Persisted JSON, Migrations module)
- `lat.md/provenance-integrity.md` (Snapshot integrity, Canonical hashing)
- `lat.md/persistence.md` (Run store, Canonical state and persistence)
- `lat.md/validity.md` (Publication gates, validity surface)
- `README.md`

`lat.md/plans/**`, `lat.md/deferred/**`, `lat.md/tests/**`, `lat.md/.cache/**` were not read.

## Limitations

- **No full 365-day live dispatcher year.** A live simulated day takes ~5–10 s in this environment (the 3-phase probe took ~30 s including engine boot and 3 `end_phase` ticks), so a 1,460-tick season is impractical here. Year-scale evidence relies on: the same code path running for every commit; the committed seed-1 full-year reference hash in `realism/bench/bench.json` (`finalStateHash: a8713b8ee93cd68b6377f7e9e52b8a4f5f1453fe94cc614e2800347d8c1e54c8`, 1,460 ticks); and `DAYS_PER_CROP_YEAR = 365` / `TICKS_PER_CROP_YEAR = 1460` in `src/farmbench/core/calendar.ts`.
- The probe did not invoke a live model provider (no operator authorization), consistent with the prompt.
- The probe exercised 3 interactive phase commits, not a full scripted year; the watermark gap (F1) was probed by directly constructing a re-commit, which is how a future amend path would call the store.

## Regression note

- `tests/unit/persistence/integrity.test.ts` already covers SQL tamper of `state_snapshot` and SQL tamper of a posting memo (`ROW_HASH_MISMATCH`) and incremental appends; it does **not** cover an in-place edit below the watermark (F1) — add one when fixing F1.
