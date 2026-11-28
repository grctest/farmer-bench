# Stage 7 — Replay probe

Does a full replay produce each row exactly once?

**What works (`source-verified`).** `src/farmbench/runner/replay-cursor.ts#buildFullReplayTimeline` merges day logs and events with deterministic ordering (documented in `lat.md/runner-internals.md#Replay timelines and perturbation:99-101`); it is read-only and never re-invokes the engine. Insert-side idempotency (`ON CONFLICT DO NOTHING`) plus bounded reads (`snapshot-storage.ts:155-160`) make replay duplicate-free. `tests/unit/persistence/integrity.test.ts` and `tests/unit/persistence/transcript-evidence.test.ts` source-specify the replay contract (`committed-artifact`).

**What is broken/missing.** The agent cannot run or observe this proof inside a season — no replay-frame tool and no cursor field in `Observation` (F1). Migrated NULL-hash rows evade verification (postcommit F1).

**Fix.** F1 here; backfill hashes (postcommit F1); add `get_replay_frame` (canonical F2).
