# Verification

Executed 2026-12-29 against the current `src/` and `lat.md/` tree.
Runtime: Bun 1.5.0 (the repo pins `bun@1.3.14` in `package.json`; the local
binary is 1.5.0). Seed: `1`. No model provider invoked.

## Evidence classes

| Class | Used for |
|---|---|
| `runtime-probed` | Scenario A/B/C runs, hashes, ledger rows, resume equality, CLI `verify-run` and `replay --resume` |
| `source-verified` | Anchor presence, symbol occurrences, schema inspection, doc references |

## Source anchors

| Anchor | File present | Exported | Occurrences in `src/` |
|---|---|---|---|
| `src/farmbench/persistence/run-manifest.ts#verifyRunManifest` | yes | yes | 7 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | 9 |
| `src/farmbench/core/canonical.ts#canonicalHash` | yes | yes | 147 |
| `src/farmbench/persistence/atomic-write.ts#writeFileAtomic` | yes | yes | 12 |
| `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` | yes | yes | 5 |
| `src/farmbench/persistence/run-store.ts#commitPhaseImpl` | yes | internal | 2 |
| `src/farmbench/persistence/run-store.ts#truncateRunAfterImpl` | yes | internal | 2 |
| `src/farmbench/persistence/archive.ts#verifyRunArchiveManifest` | yes | yes | 17 |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/persistence.md` | yes |
| `lat.md/persistence.md#Run store` | yes |
| `lat.md/persistence.md#Canonical state and persistence` | yes |
| `lat.md/persistence-formats.md#Atomic writes` | yes |
| `lat.md/persistence-formats.md#Snapshot storage module` | yes |
| `lat.md/provenance-integrity.md#Snapshot integrity` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/simulation.md#Determinism` | yes |
| `lat.md/cli-and-operations.md#Replay and reporting` | yes |

## Rejection codes

No dispatcher rejection codes were raised: every `end_phase` call returned
`code: OK`. The only rejection codes observed are the read-time integrity
guards on tampered evidence — `STATE_HASH_MISMATCH` (snapshot payload) and
`ROW_HASH_MISMATCH` (ledger row).

## Probe run summary

| Scenario | Child exit | Post-crash latest snapshot | Recovery result |
|---|---|---|---|
| A — SIGKILL after Night mutation, before commit | `SIGKILL` | tick 2 evening, 3 snapshots, 2 day-logs, 3 ledger rows | resumed to tick 4 → `23f7d9e4…` == clean |
| B — SIGKILL inside commit transaction | `SIGKILL` | tick 2 evening, 3 snapshots, 2 day-logs, 3 ledger rows (partial row rolled back) | no torn rows |
| C — SIGKILL after Night commit | `SIGKILL` | tick 3 night, 4 snapshots, 3 day-logs, 4 ledger rows | resumed to tick 4 → `23f7d9e4…` == clean |

| Check | Value |
|---|---|
| Recovered canonical hash | `23f7d9e4a419afeeb3e2624f28ee5b35f0a024a96b73e7a80f78ea0e76ddcb05` |
| Recovered raw snapshot hash | `738fb18e4bc65caf1f0b9fc5298438b1dcfa6efd395cf64baeafc48649595413` |
| Clean hash / fresh seed-1 hash | identical to recovered |
| Postings | 19, unique, identical ids to clean (`POST-000001` … `POST-000019`) |
| Night-added postings | 16 (`POST-000004` … `POST-000019`) |
| Idempotent re-commit | snapshots 5→5, ledger rows 19→19 |
| Chain revalidation | 5/5 snapshots, 19 ledger rows |
| Manifest / archive | `true` / `true` (rootHash `5ac7acbe…`) |
| Tamper detection | snapshot → `STATE_HASH_MISMATCH`; ledger → `ROW_HASH_MISMATCH` |
| Score | recovered == clean == `22,056,774` cents |
| CLI `verify-run` | `{"ok": true, "archiveVerified": true}`, exit 0 |
| CLI `replay --resume --until-day 2 --strict` | `resumeTick 3`, `verifiedTick 4`, `equal: true`, exit 0 |
| CLI `replay --resume --strict` (no `--until-day`) | `replayPerformed: false`, `equal: true` (see F2) |

## Files written

- `README.md`
- `01-atomic-commit-and-wal.md`
- `02-crash-before-night-commit.md`
- `02-replay-and-exactly-once.md`
- `03-crash-mid-commit-transaction.md`
- `03-chain-validity-and-determinism.md`
- `04-crash-after-night-commit.md`
- `findings-and-fixes.md`
- `verification.md`
- `probes/scenario-lib.ts`
- `probes/scenario-night-crash.ts`
- `probes/scenario-midtx-crash.ts`
- `probes/scenario-night-committed-crash.ts`
- `probes/run-probe.ts`
- `probes/probe-evidence.json`
- `probes/cli-verify-run.json`
- `probes/cli-replay-resume.json`

## Repro command

```sh
cd /workspace/farmer-bench
bun prompt_results/testing-readiness/crash-consistent-wal-replay-probe/probes/run-probe.ts
```

---

## Implementation verification (2026-12-30)

Re-verified after implementing F1–F5 and the Info doc note. The original audit
tables above are left unchanged.

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/persistence/phase-journal-replay.test.ts` | **6 pass, 0 fail** |
| `bun test tests/unit/persistence/migration-verification.test.ts` | **15 pass, 0 fail** (all legacy versions migrate to v12) |
| `bun test tests/unit/cli.test.ts -t "replay"` | **2 pass, 0 fail** |
| `bun test tests/unit/persistence/transcript-evidence.test.ts` | **4 pass, 0 fail** |
| `bunx biome check src/farmbench/persistence/migrations.ts src/farmbench/persistence/run-store.ts src/farmbench/persistence/snapshot-storage.ts src/farmbench/runner/phase-advance.ts src/farmbench/cli/commands/replay.ts` | clean (2 pre-existing `noShadow` warnings) |
| `bunx tsc --noEmit` (filtered to touched files) | no type errors in touched files |
| `lat check` | no errors in the three touched `lat.md` files (pre-existing errors only elsewhere) |

### New regression tests (`tests/unit/persistence/phase-journal-replay.test.ts`)

| Test | What it proves |
|---|---|
| `write-ahead phase journal > records a pass before mutation and settles it on commit` | Night pass (tick 3) has a `phase_journal` row written before `endPhase` and settled `committed` by the commit; no pending rows after a clean run |
| `write-ahead phase journal > leaves a started row for an interrupted pass and reports it on resume` | A `started` marker from an interrupted pass survives; `replay --resume` reports it in `pendingPhaseJournal` and still requires an actual replay |
| `replay --resume without --until-day > replays the last committed frame instead of comparing it with itself` | Default resume now replays from the previous snapshot (`resumeTick 1 → verifiedTick 2`, `replayPerformed: true`, `equal: true`) |
| `replay --resume without --until-day > rejects a run with a single snapshot rather than self-comparing` | Exit `2` with the no-prior-frame message |
| `snapshot dedupe uniqueness > writeSnapshot is idempotent and the dedupe index rejects duplicates` | `ON CONFLICT` dedupe and the unique index reject a raw duplicate insert |
| `truncateRunAfter watermarks > restores the checkpoint snapshot ledger/event lengths` | Rollback restores the checkpoint's posting/event watermarks instead of zeroing them |

### Probe re-run

`bun prompt_results/testing-readiness/crash-consistent-wal-replay-probe/probes/run-probe.ts`
was re-run against the fixed tree and **exited 0**: scenario A and C still end in
`SIGKILL`, recover to the same tick-4 state as the clean run, and the
comparison block reports `resumedEqualsClean`, `committedCrashEqualsClean`,
`freshEqualsResumed`, `cleanEqualsFresh`, `postingsEqual`, `eventsEqual`,
`postingIdsUnique`, `ledgerRowsMatchState` and `scoresEqual` all `true`. The
post-crash store's table list now includes `phase_journal`. The re-run's
canonical hashes differ from the 2026-12-29 audit run (`edbc3d94…` vs
`23f7d9e4…`) because unrelated engine changes landed in the shared workspace
between runs; the equality relations (the durability property) are unchanged.
The original probe script computes the Night tick via `endPhase` directly, so
`phase_journal` coverage of the uncommitted Night window is additionally proven
by `tests/unit/persistence/phase-journal-replay.test.ts`.

### Files written

- `src/farmbench/persistence/migrations.ts`
- `src/farmbench/persistence/run-store.ts`
- `src/farmbench/persistence/snapshot-storage.ts`
- `src/farmbench/runner/phase-advance.ts`
- `src/farmbench/runner/dispatcher.ts` (adds the journal methods to `SessionPersistence`)
- `src/farmbench/cli/commands/replay.ts`
- `lat.md/persistence.md`
- `lat.md/persistence-formats.md`
- `lat.md/cli-and-operations.md`
- `tests/unit/persistence/phase-journal-replay.test.ts`
- `tests/unit/persistence/run-store.test.ts`
- `tests/unit/runner/dispatcher.test.ts`, `tests/unit/runner/memory-scratchpad.test.ts` (mock store gains the journal methods)
- `findings-and-fixes.md` (Implementation status appended)
- `README.md` (verdict updated)
- `verification.md` (this section)
- `probes/probe-evidence.json` (refreshed by the probe re-run)
