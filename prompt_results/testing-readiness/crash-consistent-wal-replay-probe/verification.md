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
